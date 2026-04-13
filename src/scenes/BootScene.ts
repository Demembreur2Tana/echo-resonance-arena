import Phaser from 'phaser';
import { GRID, COLORS } from '../config';

type Point = { x: number; y: number };

export default class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create(): void {
    this.makeTileTextures();
    this.makeCharacterTextures();
    this.makePortraitTextures();
    this.makeSpellIcons();
    this.makeFxTextures();
    this.makeLootTextures();
    this.makeUiTextures();
    this.scene.start('MenuScene');
  }

  private tex(
    key: string,
    width: number,
    height: number,
    draw: (g: Phaser.GameObjects.Graphics) => void,
  ): void {
    const g = this.add.graphics();
    draw(g);
    g.generateTexture(key, width, height);
    g.destroy();
  }

  private diamond(width: number, height: number, inset = 0): Point[] {
    return [
      { x: width / 2, y: inset },
      { x: width - inset, y: height / 2 },
      { x: width / 2, y: height - inset },
      { x: inset, y: height / 2 },
    ];
  }

  private strokeDiamond(
    g: Phaser.GameObjects.Graphics,
    w: number, h: number,
    color: number, alpha: number,
    inset = 0, lw = 1,
  ): void {
    g.lineStyle(lw, color, alpha);
    g.strokePoints(this.diamond(w, h, inset), true);
  }

  private fillDiamond(
    g: Phaser.GameObjects.Graphics,
    w: number, h: number,
    color: number, alpha: number,
    inset = 0,
  ): void {
    g.fillStyle(color, alpha);
    g.fillPoints(this.diamond(w, h, inset), true);
  }

  // ─── TILES ────────────────────────────────────────────────────────────────

  private makeTileTextures(): void {
    const W = GRID.TILE_W;
    const H = GRID.TILE_H;
    const cx = W / 2;
    const cy = H / 2;

    /**
     * Circuit-board diamond tile.
     * trace  = colour of the PCB trace lines & solder nodes
     */
    const makeTile = (
      key: string,
      fill: number,
      border: number,
      trace: number,
    ): void => {
      this.tex(key, W, H + 12, g => {
        // Drop-shadow ellipse below the tile
        g.fillStyle(COLORS.SHADOW, 0.48)
          .fillEllipse(cx, cy + 10, W * 0.84, H * 0.5);

        // Base — very dark metal
        this.fillDiamond(g, W, H, 0x020504, 1);
        // Tinted fill
        this.fillDiamond(g, W, H, fill, 0.97, 2);
        // Very subtle inner highlight (simulates bevelled plate)
        this.fillDiamond(g, W, H - 5, 0xffffff, 0.03, 9);

        // ── Circuit traces ──────────────────────────────────────────────────
        g.lineStyle(1, trace, 0.62);
        // Horizontal runs (left & right of centre node)
        g.lineBetween(13, cy, cx - 9, cy);
        g.lineBetween(cx + 9, cy, W - 13, cy);
        // Vertical runs (top & bottom)
        g.lineBetween(cx, 6, cx, cy - 7);
        g.lineBetween(cx, cy + 7, cx, H - 6);
        // Corner elbows
        g.lineStyle(1, trace, 0.38);
        g.lineBetween(20, cy - 1, 20, cy - 6);   // left-up elbow
        g.lineBetween(W - 20, cy + 1, W - 20, cy + 6); // right-down elbow
        g.lineBetween(cx - 3, 9, cx + 3, 9);     // top cap
        g.lineBetween(cx - 3, H - 9, cx + 3, H - 9); // bottom cap

        // ── Solder nodes ────────────────────────────────────────────────────
        g.fillStyle(trace, 0.88).fillCircle(cx, cy, 3);      // centre node
        g.fillStyle(trace, 0.48).fillCircle(13, cy, 1.8);    // left
        g.fillStyle(trace, 0.48).fillCircle(W - 13, cy, 1.8); // right
        g.fillStyle(trace, 0.48).fillCircle(cx, 7, 1.8);     // top
        g.fillStyle(trace, 0.48).fillCircle(cx, H - 7, 1.8); // bottom
        // Centre inner spec
        g.fillStyle(0xffffff, 0.18).fillCircle(cx, cy, 1.2);

        // ── Borders ─────────────────────────────────────────────────────────
        this.strokeDiamond(g, W, H, border, 0.86, 0, 2);
        this.strokeDiamond(g, W, H - 4, 0xffffff, 0.04, 7);
      });
    };

    makeTile('tile_normal', COLORS.TILE_NORMAL,  COLORS.TILE_BORDER,   0x1e4830);
    makeTile('tile_hover',  COLORS.TILE_HOVER,   COLORS.TILE_BORDER_H, 0x44ff88);
    makeTile('tile_move',   COLORS.TILE_MOVE,    0x33bbff,             0x22aaff);
    makeTile('tile_spell',  COLORS.TILE_SPELL,   COLORS.CORAL,         0xff8833);
    makeTile('tile_echo',   0x14102a,            COLORS.ECHO_ALT,      0x77aaff);

    // Blocked tile — dead / burned-out circuit
    this.tex('tile_blocked', W, H + 18, g => {
      g.fillStyle(COLORS.SHADOW, 0.45)
        .fillEllipse(W / 2, H / 2 + 12, W * 0.78, H * 0.42);
      this.fillDiamond(g, W, H, 0x020504, 1);
      this.fillDiamond(g, W, H, 0x0c1209, 0.94, 3);
      this.strokeDiamond(g, W, H, 0x182a1e, 0.78, 0, 2);

      // Broken, incomplete traces
      g.lineStyle(1, 0x1a3220, 0.44);
      g.lineBetween(13, H / 2, W / 2 - 16, H / 2);     // left stub
      g.lineBetween(W / 2 + 16, H / 2, W - 16, H / 2); // right stub
      // Scorch diagonal
      g.lineStyle(1, 0x0e1a10, 0.6);
      g.lineBetween(W / 2 - 7, H / 2 - 9, W / 2 + 9, H / 2 + 7);
      // Dead node
      g.fillStyle(0x162618, 0.6).fillCircle(W / 2, H / 2, 3);
    });

    // ── Server Tower (replaces fantasy obelisk) ──────────────────────────────
    this.tex('obelisk', 48, 96, g => {
      // Shadow
      g.fillStyle(COLORS.SHADOW, 0.38).fillEllipse(24, 88, 30, 10);

      // Base mount
      g.fillStyle(0x091410, 1).fillRoundedRect(8, 72, 32, 16, 4);
      g.lineStyle(1, 0x1e3828, 0.8).strokeRoundedRect(8, 72, 32, 16, 4);

      // Chassis body
      g.fillStyle(0x0c1c18, 1).fillRoundedRect(12, 14, 24, 58, 4);
      g.fillStyle(0x142a22, 1).fillRoundedRect(14, 16, 20, 54, 3);

      // Rack slots
      for (let i = 0; i < 5; i++) {
        const sy = 20 + i * 10;
        g.fillStyle(0x091410, 1).fillRect(15, sy, 18, 7);
        g.lineStyle(1, 0x1e3828, 0.55).strokeRect(15, sy, 18, 7);
      }

      // Ventilation grid
      for (let i = 0; i < 4; i++) {
        g.fillStyle(0x040a08, 1).fillRect(16, 54 + i * 3, 16, 1);
      }

      // Status LEDs (top row of first slot)
      g.fillStyle(COLORS.ECHO, 0.9).fillCircle(19, 23, 1.6);
      g.fillStyle(COLORS.GOLD, 0.9).fillCircle(24, 23, 1.6);
      g.fillStyle(0xff4422, 0.9).fillCircle(29, 23, 1.6);

      // Top indicator bar (glowing green)
      g.fillStyle(COLORS.ECHO, 0.22).fillRoundedRect(12, 8, 24, 8, 3);
      g.lineStyle(2, COLORS.ECHO, 0.88).strokeRoundedRect(12, 8, 24, 8, 3);
      g.fillStyle(COLORS.ECHO, 0.5).fillRect(16, 10, 16, 4);
    });
  }

  // ─── CHARACTERS ───────────────────────────────────────────────────────────

  private makeCharacterTextures(): void {
    this.makeSentinelSprite();
    this.makeAssaultDroneSprite();
    this.makeTargetingUnitSprite();
    this.makeSiegeMechSprite();
  }

  /** Sentinel MK-7 — the player unit */
  private makeSentinelSprite(): void {
    this.tex('char_player', 56, 80, g => {
      g.fillStyle(0x000000, 0.26).fillEllipse(28, 74, 32, 10);

      // Legs — mechanical struts
      g.fillStyle(0x0c1e16, 1).fillRect(17, 55, 9, 18);
      g.fillStyle(0x0c1e16, 1).fillRect(30, 55, 9, 18);
      g.fillStyle(COLORS.PLAYER, 0.22).fillRect(18, 57, 7, 14);
      g.fillStyle(COLORS.PLAYER, 0.22).fillRect(31, 57, 7, 14);

      // Feet / ankle joints
      g.fillStyle(0x0a1810, 1).fillRoundedRect(13, 70, 13, 6, 2);
      g.fillStyle(0x0a1810, 1).fillRoundedRect(30, 70, 13, 6, 2);

      // Hip joint
      g.fillStyle(0x152e22, 1).fillRoundedRect(16, 52, 24, 6, 3);

      // Torso chassis
      g.fillStyle(0x0e2018, 1).fillRoundedRect(15, 30, 26, 24, 5);
      g.fillStyle(0x18382a, 1).fillRoundedRect(17, 32, 22, 20, 4);

      // Chest circuit lines
      g.lineStyle(1, COLORS.ECHO, 0.65);
      g.lineBetween(19, 43, 37, 43);
      g.lineBetween(28, 34, 28, 50);

      // Power core — glowing circle in chest
      g.fillStyle(COLORS.ECHO, 0.18).fillCircle(28, 42, 7);
      g.fillStyle(COLORS.ECHO, 0.9).fillCircle(28, 42, 3.5);
      g.fillStyle(COLORS.PLAYER_CORE, 0.7).fillCircle(28, 42, 1.8);

      // Shoulder pads
      g.fillStyle(0x183828, 1).fillRoundedRect(8, 30, 9, 13, 3);
      g.fillStyle(0x183828, 1).fillRoundedRect(39, 30, 9, 13, 3);
      g.lineStyle(1, COLORS.ECHO, 0.35);
      g.lineBetween(8, 36, 17, 36);
      g.lineBetween(39, 36, 48, 36);

      // Head unit
      g.fillStyle(0x0c1e16, 1).fillRoundedRect(17, 12, 22, 20, 5);
      g.fillStyle(0x18342a, 1).fillRoundedRect(19, 14, 18, 16, 4);

      // Visor — horizontal scan line
      g.fillStyle(COLORS.PLAYER, 0.42).fillRect(20, 19, 16, 5);
      g.fillStyle(COLORS.PLAYER_CORE, 0.92).fillRect(20, 20, 16, 3);

      // Weapon arm (right)
      g.fillStyle(0x183828, 1).fillRoundedRect(39, 36, 7, 14, 3);
      g.lineStyle(3, 0x1a3828, 1).lineBetween(43, 50, 49, 42);
      g.fillStyle(COLORS.PLAYER, 0.32).fillCircle(49, 40, 6);
      g.fillStyle(COLORS.PLAYER, 1).fillCircle(49, 40, 3.5);
      g.fillStyle(COLORS.PLAYER_CORE, 0.7).fillCircle(49, 40, 1.5);

      // Ground ring
      g.lineStyle(1, 0xffffff, 0.1).strokeEllipse(28, 74, 26, 6);
    });
  }

  /** Assault Drone — fast aggressive basic enemy */
  private makeAssaultDroneSprite(): void {
    this.tex('char_enemy_basic', 54, 80, g => {
      g.fillStyle(0x000000, 0.28).fillEllipse(27, 74, 30, 10);

      // Thruster stalk
      g.fillStyle(0x1e1008, 1).fillRect(24, 56, 6, 16);
      g.fillStyle(COLORS.ENEMY_BASIC, 0.3).fillRect(25, 60, 4, 10);

      // Thruster base
      g.fillStyle(0x2a1408, 1).fillRoundedRect(16, 68, 22, 8, 3);
      g.fillStyle(COLORS.ENEMY_BASIC, 0.2).fillRoundedRect(18, 69, 18, 5, 2);

      // Body — angular frame
      g.fillStyle(0x1e1008, 1).fillPoints([
        { x: 27, y: 16 }, { x: 44, y: 36 },
        { x: 44, y: 54 }, { x: 27, y: 58 },
        { x: 10, y: 54 }, { x: 10, y: 36 },
      ], true);
      g.fillStyle(0x3a2010, 1).fillPoints([
        { x: 27, y: 20 }, { x: 40, y: 38 },
        { x: 40, y: 52 }, { x: 27, y: 56 },
        { x: 14, y: 52 }, { x: 14, y: 38 },
      ], true);

      // Blade arms
      g.fillStyle(0x2a1606, 1);
      g.fillTriangle(10, 36, 2, 28, 10, 50);  // left blade
      g.fillTriangle(44, 36, 52, 28, 44, 50); // right blade
      g.lineStyle(1, COLORS.ENEMY_BASIC, 0.5);
      g.lineBetween(6, 30, 10, 46);
      g.lineBetween(48, 30, 44, 46);

      // Sensor eye
      g.fillStyle(0x1a0c04, 1).fillCircle(27, 36, 10);
      g.fillStyle(COLORS.ENEMY_BASIC, 0.9).fillCircle(27, 36, 7);
      g.fillStyle(0x180c04, 1).fillCircle(27, 36, 4);
      g.fillStyle(COLORS.ENEMY_BASIC, 1).fillCircle(27, 36, 2.2);
      g.fillStyle(0xffffff, 0.4).fillCircle(25, 34, 1.2);

      // Circuit trace on body
      g.lineStyle(1, COLORS.ENEMY_BASIC, 0.4);
      g.lineBetween(27, 24, 27, 30);
      g.lineBetween(19, 46, 35, 46);

      g.lineStyle(1, 0xffffff, 0.1).strokeEllipse(27, 74, 24, 6);
    });
  }

  /** Targeting Unit — ranged sniper drone */
  private makeTargetingUnitSprite(): void {
    this.tex('char_enemy_range', 56, 82, g => {
      g.fillStyle(0x000000, 0.28).fillEllipse(28, 76, 30, 10);

      // Hover strut (thin)
      g.fillStyle(0x200a14, 1).fillRect(25, 58, 6, 16);
      g.fillStyle(COLORS.ENEMY_RANGE, 0.25).fillRect(26, 62, 4, 10);

      // Stabiliser fins
      g.fillStyle(0x28101a, 1).fillRoundedRect(14, 68, 28, 7, 3);
      g.fillStyle(COLORS.ENEMY_RANGE, 0.15).fillRoundedRect(16, 69, 24, 4, 2);

      // Body — floating orb chassis
      g.fillStyle(0x20101a, 1).fillCircle(28, 38, 16);
      g.fillStyle(0x361828, 1).fillCircle(28, 38, 13);

      // Targeting ring
      g.lineStyle(2, COLORS.ENEMY_RANGE, 0.8).strokeCircle(28, 38, 18);
      g.lineStyle(1, COLORS.ENEMY_RANGE, 0.3).strokeCircle(28, 38, 22);

      // Reticle cross-hairs
      g.lineStyle(1, COLORS.ENEMY_RANGE, 0.55);
      g.lineBetween(28, 20, 28, 28); // top
      g.lineBetween(28, 48, 28, 56); // bottom (into strut)
      g.lineBetween(10, 38, 18, 38); // left
      g.lineBetween(38, 38, 46, 38); // right
      // Corner ticks
      g.lineBetween(16, 26, 20, 30);
      g.lineBetween(40, 26, 36, 30);
      g.lineBetween(16, 50, 20, 46);
      g.lineBetween(40, 50, 36, 46);

      // Lens / sensor core
      g.fillStyle(0x1a0c12, 1).fillCircle(28, 38, 7);
      g.fillStyle(COLORS.ENEMY_RANGE, 0.7).fillCircle(28, 38, 4.5);
      g.fillStyle(0xffffff, 0.22).fillCircle(26, 36, 2);

      // Emitter barrel (right side)
      g.fillStyle(0x28101a, 1).fillRoundedRect(42, 35, 12, 6, 2);
      g.fillStyle(COLORS.ENEMY_RANGE, 0.7).fillRect(50, 37, 4, 2);

      g.lineStyle(1, 0xffffff, 0.1).strokeEllipse(28, 76, 24, 6);
    });
  }

  /** Siege Mech — heavy tank unit */
  private makeSiegeMechSprite(): void {
    this.tex('char_enemy_tank', 66, 88, g => {
      g.fillStyle(0x000000, 0.32).fillEllipse(33, 82, 38, 12);

      // Tracks / base
      g.fillStyle(0x14101e, 1).fillRoundedRect(6, 66, 54, 14, 5);
      g.fillStyle(0x1e1830, 1).fillRoundedRect(8, 68, 50, 10, 4);
      // Track detail
      for (let i = 0; i < 7; i++) {
        g.fillStyle(0x10182a, 1).fillRect(9 + i * 7, 69, 5, 8);
      }

      // Lower torso
      g.fillStyle(0x16102a, 1).fillRoundedRect(10, 46, 46, 22, 6);
      g.fillStyle(0x221844, 1).fillRoundedRect(13, 49, 40, 16, 5);

      // Shoulder weapons
      g.fillStyle(0x14102a, 1).fillRoundedRect(2, 32, 14, 22, 4);
      g.fillStyle(0x14102a, 1).fillRoundedRect(50, 32, 14, 22, 4);
      // Cannon barrels
      g.fillStyle(0x0e0c1e, 1).fillRoundedRect(0, 38, 8, 6, 2);
      g.fillStyle(0x0e0c1e, 1).fillRoundedRect(58, 38, 8, 6, 2);
      g.fillStyle(COLORS.ENEMY_TANK, 0.6).fillCircle(1, 41, 2);
      g.fillStyle(COLORS.ENEMY_TANK, 0.6).fillCircle(65, 41, 2);

      // Upper torso / cockpit
      g.fillStyle(0x180e2e, 1).fillRoundedRect(14, 20, 38, 28, 8);
      g.fillStyle(0x241a48, 1).fillRoundedRect(17, 23, 32, 22, 7);

      // Visor slit
      g.fillStyle(COLORS.ENEMY_TANK, 0.22).fillRoundedRect(19, 29, 28, 8, 3);
      g.fillStyle(COLORS.ENEMY_TANK, 0.78).fillRoundedRect(19, 30, 28, 6, 2);
      g.fillStyle(0xffffff, 0.18).fillRect(21, 31, 8, 3);

      // Chest power core
      g.fillStyle(COLORS.ENEMY_TANK, 0.2).fillCircle(33, 52, 8);
      g.fillStyle(COLORS.ENEMY_TANK, 0.7).fillCircle(33, 52, 5);
      g.fillStyle(0xffffff, 0.22).fillCircle(31, 50, 2.2);

      // Circuit lines on torso
      g.lineStyle(1, COLORS.ENEMY_TANK, 0.4);
      g.lineBetween(20, 52, 27, 52);
      g.lineBetween(39, 52, 46, 52);
      g.lineBetween(33, 44, 33, 48);

      g.lineStyle(1, 0xffffff, 0.1).strokeEllipse(33, 82, 32, 8);
    });
  }

  // ─── PORTRAITS ────────────────────────────────────────────────────────────

  private makePortraitTextures(): void {
    this.makeSentinelPortrait();
    this.makeAssaultDronePortrait();
    this.makeTargetingUnitPortrait();
    this.makeSiegeMechPortrait();
  }

  private makeSentinelPortrait(): void {
    this.tex('portrait_guardian', 260, 310, g => {
      // Aura
      g.fillStyle(COLORS.ECHO, 0.07).fillCircle(130, 110, 92);
      g.fillStyle(COLORS.PLAYER, 0.04).fillCircle(130, 110, 118);
      g.lineStyle(3, COLORS.PLAYER, 0.32).strokeCircle(130, 110, 68);
      g.lineStyle(1.5, COLORS.ECHO, 0.48).strokeCircle(130, 110, 88);

      // Body
      g.fillStyle(0x0c1e18, 1).fillTriangle(44, 296, 130, 120, 216, 296);
      g.fillStyle(0x162e24, 1).fillTriangle(60, 290, 130, 134, 200, 290);

      // Torso chassis
      g.fillStyle(0x0e2018, 1).fillRoundedRect(92, 140, 76, 80, 14);
      g.fillStyle(0x182e24, 1).fillRoundedRect(97, 145, 66, 70, 12);

      // Power core
      g.fillStyle(COLORS.ECHO, 0.18).fillCircle(130, 182, 22);
      g.fillStyle(COLORS.ECHO, 0.9).fillCircle(130, 182, 12);
      g.fillStyle(COLORS.PLAYER_CORE, 0.7).fillCircle(130, 182, 6);

      // Circuit traces on chest
      g.lineStyle(2, COLORS.ECHO, 0.55);
      g.lineBetween(100, 182, 118, 182);
      g.lineBetween(142, 182, 160, 182);
      g.lineBetween(130, 148, 130, 170);
      g.lineBetween(130, 194, 130, 218);

      // Head unit
      g.fillStyle(0x0c1e18, 1).fillRoundedRect(96, 54, 68, 68, 16);
      g.fillStyle(0x182e24, 1).fillRoundedRect(100, 58, 60, 60, 14);

      // Visor
      g.fillStyle(COLORS.PLAYER, 0.36).fillRect(104, 80, 52, 16);
      g.fillStyle(COLORS.PLAYER_CORE, 0.9).fillRect(104, 82, 52, 10);
      g.fillStyle(0xffffff, 0.18).fillRect(106, 83, 18, 7);

      // Shoulder pads
      g.fillStyle(0x162e24, 1).fillRoundedRect(68, 130, 28, 38, 8);
      g.fillStyle(0x162e24, 1).fillRoundedRect(164, 130, 28, 38, 8);

      // Weapon arm glow
      g.fillStyle(COLORS.PLAYER, 0.28).fillCircle(210, 98, 22);
      g.fillStyle(COLORS.PLAYER, 1).fillCircle(210, 98, 11);
      g.fillStyle(COLORS.PLAYER_CORE, 0.55).fillCircle(210, 98, 5);
      g.lineStyle(5, COLORS.PLAYER, 0.8).lineBetween(176, 148, 210, 98);
    });
  }

  private makeAssaultDronePortrait(): void {
    this.tex('portrait_raider', 220, 250, g => {
      g.fillStyle(COLORS.ENEMY_BASIC, 0.07).fillCircle(110, 96, 78);
      g.lineStyle(2, COLORS.ENEMY_BASIC, 0.3).strokeCircle(110, 96, 72);

      // Body
      g.fillStyle(0x1e1008, 1).fillPoints([
        { x: 110, y: 28 }, { x: 178, y: 90 },
        { x: 178, y: 172 }, { x: 110, y: 190 },
        { x: 42, y: 172 }, { x: 42, y: 90 },
      ], true);
      g.fillStyle(0x3a2010, 1).fillPoints([
        { x: 110, y: 38 }, { x: 166, y: 96 },
        { x: 166, y: 164 }, { x: 110, y: 180 },
        { x: 54, y: 164 }, { x: 54, y: 96 },
      ], true);

      // Blades
      g.fillStyle(0x2a1606, 1).fillTriangle(42, 90, 8, 68, 42, 148);
      g.fillStyle(0x2a1606, 1).fillTriangle(178, 90, 212, 68, 178, 148);
      g.lineStyle(2, COLORS.ENEMY_BASIC, 0.55);
      g.lineBetween(14, 74, 42, 140);
      g.lineBetween(206, 74, 178, 140);

      // Eye
      g.fillStyle(0x180c04, 1).fillCircle(110, 108, 36);
      g.fillStyle(COLORS.ENEMY_BASIC, 0.9).fillCircle(110, 108, 26);
      g.fillStyle(0x180c04, 1).fillCircle(110, 108, 14);
      g.fillStyle(COLORS.ENEMY_BASIC, 1).fillCircle(110, 108, 7);
      g.fillStyle(0xffffff, 0.36).fillCircle(104, 102, 5);

      // Traces
      g.lineStyle(1.5, COLORS.ENEMY_BASIC, 0.4);
      g.lineBetween(110, 44, 110, 70);
      g.lineBetween(62, 130, 158, 130);
    });
  }

  private makeTargetingUnitPortrait(): void {
    this.tex('portrait_seer', 220, 250, g => {
      g.fillStyle(COLORS.ENEMY_RANGE, 0.07).fillCircle(110, 96, 74);

      // Body orb
      g.fillStyle(0x20101a, 1).fillCircle(110, 100, 64);
      g.fillStyle(0x301828, 1).fillCircle(110, 100, 54);

      // Targeting rings
      g.lineStyle(3, COLORS.ENEMY_RANGE, 0.78).strokeCircle(110, 100, 72);
      g.lineStyle(1.5, COLORS.ENEMY_RANGE, 0.3).strokeCircle(110, 100, 84);

      // Cross-hairs
      g.lineStyle(2, COLORS.ENEMY_RANGE, 0.6);
      g.lineBetween(110, 18, 110, 52);
      g.lineBetween(110, 148, 110, 182);
      g.lineBetween(28, 100, 62, 100);
      g.lineBetween(158, 100, 192, 100);
      g.lineStyle(1.5, COLORS.ENEMY_RANGE, 0.38);
      g.lineBetween(44, 56, 62, 74);
      g.lineBetween(176, 56, 158, 74);
      g.lineBetween(44, 144, 62, 126);
      g.lineBetween(176, 144, 158, 126);

      // Hover struts
      g.fillStyle(0x2a1826, 1).fillRoundedRect(72, 162, 76, 12, 4);
      g.fillStyle(0x1e1020, 1).fillTriangle(88, 174, 80, 236, 96, 236);
      g.fillStyle(0x1e1020, 1).fillTriangle(132, 174, 124, 236, 140, 236);

      // Core lens
      g.fillStyle(0x1a0c12, 1).fillCircle(110, 100, 22);
      g.fillStyle(COLORS.ENEMY_RANGE, 0.72).fillCircle(110, 100, 14);
      g.fillStyle(0xffffff, 0.22).fillCircle(104, 94, 6);
    });
  }

  private makeSiegeMechPortrait(): void {
    this.tex('portrait_colossus', 240, 260, g => {
      g.fillStyle(COLORS.ENEMY_TANK, 0.07).fillCircle(120, 100, 82);

      // Tracks base
      g.fillStyle(0x12101e, 1).fillRoundedRect(18, 196, 204, 48, 10);
      g.fillStyle(0x1c1a30, 1).fillRoundedRect(24, 202, 192, 36, 8);
      for (let i = 0; i < 9; i++) {
        g.fillStyle(0x100e22, 1).fillRect(26 + i * 20, 204, 14, 30);
      }

      // Lower body
      g.fillStyle(0x14102a, 1).fillRoundedRect(26, 140, 188, 60, 12);
      g.fillStyle(0x201844, 1).fillRoundedRect(32, 146, 176, 48, 10);

      // Shoulder cannons
      g.fillStyle(0x12101e, 1).fillRoundedRect(0, 80, 44, 76, 10);
      g.fillStyle(0x12101e, 1).fillRoundedRect(196, 80, 44, 76, 10);
      g.fillStyle(0x0c0a18, 1).fillRoundedRect(0, 112, 28, 22, 5);
      g.fillStyle(0x0c0a18, 1).fillRoundedRect(212, 112, 28, 22, 5);
      g.fillStyle(COLORS.ENEMY_TANK, 0.65).fillCircle(4, 123, 5);
      g.fillStyle(COLORS.ENEMY_TANK, 0.65).fillCircle(236, 123, 5);

      // Upper torso
      g.fillStyle(0x16102e, 1).fillRoundedRect(40, 60, 160, 84, 18);
      g.fillStyle(0x221848, 1).fillRoundedRect(48, 68, 144, 70, 16);

      // Visor
      g.fillStyle(COLORS.ENEMY_TANK, 0.22).fillRoundedRect(58, 94, 124, 26, 7);
      g.fillStyle(COLORS.ENEMY_TANK, 0.75).fillRoundedRect(58, 96, 124, 20, 5);
      g.fillStyle(0xffffff, 0.18).fillRect(62, 98, 36, 14);

      // Power core
      g.fillStyle(COLORS.ENEMY_TANK, 0.2).fillCircle(120, 158, 24);
      g.fillStyle(COLORS.ENEMY_TANK, 0.7).fillCircle(120, 158, 15);
      g.fillStyle(0xffffff, 0.22).fillCircle(114, 152, 6);

      // Circuit traces
      g.lineStyle(2, COLORS.ENEMY_TANK, 0.42);
      g.lineBetween(68, 158, 104, 158);
      g.lineBetween(136, 158, 172, 158);
      g.lineBetween(120, 136, 120, 142);
    });
  }

  // ─── SPELL ICONS ──────────────────────────────────────────────────────────

  private makeSpellIcons(): void {
    const S = 50;

    const drawBase = (g: Phaser.GameObjects.Graphics, fill: number, stroke: number): void => {
      g.fillStyle(fill, 1).fillRoundedRect(0, 0, S, S, 12);
      g.fillStyle(0xffffff, 0.05).fillRoundedRect(2, 2, S - 4, 14, 9);
      g.lineStyle(1.5, stroke, 1).strokeRoundedRect(0.5, 0.5, S - 1, S - 1, 12);
    };

    // Arc Discharge — electric bolt
    this.tex('icon_strike', S, S, g => {
      drawBase(g, 0x0d2018, COLORS.ECHO);
      g.fillStyle(COLORS.ECHO, 0.9);
      // Lightning bolt shape
      g.fillTriangle(30, 8, 22, 26, 28, 26);
      g.fillTriangle(28, 24, 20, 42, 34, 26);
      g.fillStyle(0xffffff, 0.28).fillCircle(30, 8, 4);
      g.lineStyle(1, COLORS.PLAYER, 0.4).strokeCircle(30, 8, 7);
    });

    // Overclock Burst — processor / speed
    this.tex('icon_overload', S, S, g => {
      drawBase(g, 0x1e1808, COLORS.GOLD);
      g.fillStyle(COLORS.GOLD, 0.9).fillRoundedRect(16, 15, 18, 20, 4);
      g.fillStyle(0x0e0e04, 1).fillRoundedRect(19, 18, 12, 14, 3);
      // Speed lines
      g.lineStyle(2, COLORS.GOLD, 0.8);
      g.lineBetween(36, 18, 44, 14);
      g.lineBetween(36, 25, 44, 25);
      g.lineBetween(36, 32, 44, 36);
      g.fillStyle(COLORS.GOLD, 1).fillCircle(38, 25, 3);
    });

    // Self-Repair — wrench / heal cross
    this.tex('icon_mend', S, S, g => {
      drawBase(g, 0x0a2018, COLORS.LOOT_HEAL);
      g.fillStyle(COLORS.LOOT_HEAL, 1).fillRoundedRect(21, 8, 8, 34, 3);
      g.fillRoundedRect(8, 21, 34, 8, 3);
      g.lineStyle(1.5, 0xffffff, 0.22).strokeCircle(25, 25, 14);
      g.fillStyle(0xffffff, 0.12).fillCircle(25, 25, 5);
    });

    // EM Pulse — expanding ring
    this.tex('icon_repulse', S, S, g => {
      drawBase(g, 0x1a0e22, COLORS.ECHO_ALT);
      g.fillStyle(COLORS.ECHO_ALT, 1).fillCircle(25, 25, 4);
      // Concentric rings
      g.lineStyle(2, COLORS.ECHO_ALT, 0.8).strokeCircle(25, 25, 9);
      g.lineStyle(1.5, COLORS.ECHO_ALT, 0.5).strokeCircle(25, 25, 15);
      g.lineStyle(1, COLORS.ECHO_ALT, 0.28).strokeCircle(25, 25, 20);
      // Arrow hints
      g.fillStyle(COLORS.ECHO_ALT, 0.9);
      g.fillTriangle(25, 5, 29, 13, 21, 13);   // top
      g.fillTriangle(25, 45, 29, 37, 21, 37);  // bottom
      g.fillTriangle(5, 25, 13, 21, 13, 29);   // left
      g.fillTriangle(45, 25, 37, 21, 37, 29);  // right
    });
  }

  // ─── FX TEXTURES ──────────────────────────────────────────────────────────

  private makeFxTextures(): void {
    this.tex('particle', 8, 8, g => {
      g.fillStyle(COLORS.WHITE, 1).fillCircle(4, 4, 3.5);
    });

    this.tex('particle_soft', 18, 18, g => {
      g.fillStyle(COLORS.WHITE, 0.14).fillCircle(9, 9, 8);
      g.fillStyle(COLORS.WHITE, 0.6).fillCircle(9, 9, 4);
    });

    // Impact ring — electric discharge
    this.tex('fx_ring', 56, 56, g => {
      g.lineStyle(3, COLORS.ECHO, 0.84).strokeCircle(28, 28, 21);
      g.lineStyle(1, COLORS.PLAYER, 0.5).strokeCircle(28, 28, 13);
    });

    // Protocol glow (was echo_glow)
    this.tex('echo_glow', 46, 24, g => {
      g.fillStyle(COLORS.ECHO, 0.16).fillEllipse(23, 12, 40, 16);
      g.fillStyle(COLORS.PLAYER, 0.18).fillEllipse(23, 12, 22, 8);
    });

    // Protocol core (was echo_core) — circuit mandala
    this.tex('echo_core', 30, 30, g => {
      g.lineStyle(2, COLORS.ECHO, 0.92).strokeCircle(15, 15, 9);
      g.lineStyle(1, COLORS.PLAYER, 0.7);
      g.lineBetween(15, 4, 15, 26);
      g.lineBetween(4, 15, 26, 15);
      // Corner circuit nodes
      g.fillStyle(COLORS.ECHO, 0.5).fillCircle(15, 4, 1.5);
      g.fillStyle(COLORS.ECHO, 0.5).fillCircle(15, 26, 1.5);
      g.fillStyle(COLORS.ECHO, 0.5).fillCircle(4, 15, 1.5);
      g.fillStyle(COLORS.ECHO, 0.5).fillCircle(26, 15, 1.5);
      g.fillStyle(COLORS.ECHO, 1).fillCircle(15, 15, 3.5);
      g.fillStyle(COLORS.PLAYER_CORE, 0.8).fillCircle(15, 15, 1.5);
    });
  }

  // ─── LOOT TEXTURES ────────────────────────────────────────────────────────

  private makeLootTextures(): void {
    // Beam (shared base)
    this.tex('loot_beam', 24, 110, g => {
      g.fillStyle(COLORS.WHITE, 0.04).fillRoundedRect(10, 6, 4, 98, 2);
      g.fillStyle(COLORS.WHITE, 0.1).fillRoundedRect(7, 10, 10, 90, 4);
      g.fillStyle(COLORS.WHITE, 0.18).fillRoundedRect(4, 18, 16, 74, 5);
    });

    // Energy Cell (heal) — green capsule with charge bar
    this.tex('loot_potion', 28, 32, g => {
      g.fillStyle(COLORS.SHADOW, 0.34).fillEllipse(14, 28, 16, 6);
      g.fillStyle(0x0a2016, 1).fillRoundedRect(7, 10, 14, 16, 6);
      g.fillStyle(COLORS.LOOT_HEAL, 0.85).fillRoundedRect(8, 12, 12, 12, 5);
      g.fillStyle(COLORS.PLAYER_CORE, 0.72).fillRoundedRect(11, 13, 4, 8, 2);
      // Cap
      g.fillStyle(0x1a4030, 1).fillRoundedRect(10, 6, 8, 5, 2);
      g.lineStyle(1, COLORS.LOOT_HEAL, 0.6).strokeRoundedRect(7, 10, 14, 16, 6);
    });

    // Power Core (PA/PM) — hexagonal cell
    this.tex('loot_charge', 28, 32, g => {
      g.fillStyle(COLORS.SHADOW, 0.34).fillEllipse(14, 28, 16, 6);
      g.fillStyle(0x201a04, 1).fillRoundedRect(7, 10, 14, 16, 6);
      g.fillStyle(COLORS.LOOT_PA, 0.88).fillRoundedRect(8, 12, 12, 12, 5);
      // Lightning bolt inside
      g.fillStyle(0x201a04, 1);
      g.fillTriangle(15, 12, 18, 20, 13, 20);
      g.fillTriangle(13, 19, 10, 26, 16, 19);
      g.lineStyle(1, COLORS.LOOT_PA, 0.6).strokeRoundedRect(7, 10, 14, 16, 6);
    });

    // Circuit Chip (echo power) — IC chip with pins
    this.tex('loot_resonance', 30, 34, g => {
      g.fillStyle(COLORS.SHADOW, 0.34).fillEllipse(15, 30, 18, 6);
      // Chip body
      g.fillStyle(0x0a1820, 1).fillRoundedRect(7, 10, 16, 14, 3);
      g.fillStyle(COLORS.LOOT_ECHO, 0.2).fillRoundedRect(8, 11, 14, 12, 2);
      // Pins (left)
      for (let i = 0; i < 3; i++) {
        g.fillStyle(0xaaddff, 0.8).fillRect(4, 12 + i * 4, 4, 2);
      }
      // Pins (right)
      for (let i = 0; i < 3; i++) {
        g.fillStyle(0xaaddff, 0.8).fillRect(22, 12 + i * 4, 4, 2);
      }
      // Circuit trace on chip
      g.lineStyle(1, COLORS.LOOT_ECHO, 0.7);
      g.lineBetween(10, 17, 20, 17);
      g.fillStyle(COLORS.LOOT_ECHO, 1).fillCircle(15, 17, 2.2);
      g.lineStyle(1, COLORS.LOOT_ECHO, 0.5).strokeRoundedRect(7, 10, 16, 14, 3);
    });
  }

  // ─── UI TEXTURES ──────────────────────────────────────────────────────────

  private makeUiTextures(): void {
    // Circuit mandala (replaces fantasy sigil)
    this.tex('menu_sigil', 320, 320, g => {
      const cx = 160, cy = 160;
      // Outer rings
      g.lineStyle(2, COLORS.ECHO, 0.16).strokeCircle(cx, cy, 128);
      g.lineStyle(3, COLORS.GOLD, 0.18).strokeCircle(cx, cy, 100);
      g.lineStyle(2, COLORS.PLAYER, 0.14).strokeCircle(cx, cy, 74);
      g.lineStyle(1, COLORS.ECHO, 0.1).strokeCircle(cx, cy, 50);

      // Octagonal circuit spokes
      for (let i = 0; i < 8; i++) {
        const angle = Phaser.Math.DegToRad(i * 45);
        const inner = new Phaser.Math.Vector2(cx, cy)
          .add(new Phaser.Math.Vector2(Math.cos(angle) * 52, Math.sin(angle) * 52));
        const outer = new Phaser.Math.Vector2(cx, cy)
          .add(new Phaser.Math.Vector2(Math.cos(angle) * 126, Math.sin(angle) * 126));
        g.lineStyle(2, i % 2 === 0 ? COLORS.ECHO : COLORS.GOLD, 0.18);
        g.lineBetween(inner.x, inner.y, outer.x, outer.y);
        // Solder node at spoke tip
        g.fillStyle(i % 2 === 0 ? COLORS.ECHO : COLORS.GOLD, 0.28)
          .fillCircle(outer.x, outer.y, 3);
      }

      // Cross traces (horizontal + vertical)
      g.lineStyle(1.5, COLORS.ECHO, 0.14);
      g.lineBetween(32, cy, 288, cy);
      g.lineBetween(cx, 32, cx, 288);

      // Centre processor square
      g.lineStyle(2, COLORS.GOLD, 0.35).strokeRect(cx - 20, cy - 20, 40, 40);
      g.lineStyle(1, COLORS.ECHO, 0.55).strokeRect(cx - 12, cy - 12, 24, 24);
      g.fillStyle(COLORS.ECHO, 0.7).fillCircle(cx, cy, 5);
      g.fillStyle(COLORS.PLAYER_CORE, 0.5).fillCircle(cx, cy, 2.5);
    });

    // Data shard decoration (replaces menu_shard)
    this.tex('menu_shard', 42, 90, g => {
      g.fillStyle(COLORS.ECHO, 0.1).fillTriangle(21, 2, 38, 68, 16, 88);
      g.lineStyle(2, COLORS.ECHO, 0.36).strokeTriangle(21, 2, 38, 68, 16, 88);
      // Circuit line inside
      g.lineStyle(1, COLORS.PLAYER, 0.18).lineBetween(21, 12, 27, 62);
      g.fillStyle(COLORS.ECHO, 0.55).fillCircle(21, 12, 2);
      g.fillStyle(COLORS.ECHO, 0.45).fillCircle(26, 56, 2);
    });
  }
}
