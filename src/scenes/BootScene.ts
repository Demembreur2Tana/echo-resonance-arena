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
    const graphics = this.add.graphics();
    draw(graphics);
    graphics.generateTexture(key, width, height);
    graphics.destroy();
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
    width: number,
    height: number,
    color: number,
    alpha: number,
    inset = 0,
    lineWidth = 1,
  ): void {
    g.lineStyle(lineWidth, color, alpha);
    g.strokePoints(this.diamond(width, height, inset), true);
  }

  private fillDiamond(
    g: Phaser.GameObjects.Graphics,
    width: number,
    height: number,
    color: number,
    alpha: number,
    inset = 0,
  ): void {
    g.fillStyle(color, alpha);
    g.fillPoints(this.diamond(width, height, inset), true);
  }

  private makeTileTextures(): void {
    const width = GRID.TILE_W;
    const height = GRID.TILE_H;

    const makeTile = (
      key: string,
      fill: number,
      border: number,
      glow: number,
      rune: number,
      shadowAlpha: number,
    ): void => {
      this.tex(key, width, height + 12, g => {
        g.fillStyle(COLORS.SHADOW, 0.56).fillEllipse(width / 2, height / 2 + 10, width * 0.84, height * 0.5);
        this.fillDiamond(g, width, height, 0x07111a, 1);
        this.fillDiamond(g, width, height, fill, 0.98, 2);
        this.fillDiamond(g, width, height - 1, glow, shadowAlpha, 5);
        this.fillDiamond(g, width, height - 7, 0xffffff, 0.04, 12);
        this.fillDiamond(g, width, height - 12, rune, 0.08, 17);
        this.strokeDiamond(g, width, height, border, 0.92, 0, 2);
        this.strokeDiamond(g, width, height - 4, 0xffffff, 0.08, 7);
        g.lineStyle(1, rune, 0.2);
        g.lineBetween(width / 2, 6, width / 2, height - 6);
        g.lineBetween(12, height / 2, width - 12, height / 2);
        g.lineBetween(20, 12, width - 20, height - 12);
        g.lineBetween(width - 20, 12, 20, height - 12);
        g.lineStyle(2, rune, 0.46);
        g.strokeCircle(width / 2, height / 2, 6);
        g.strokeCircle(width / 2, height / 2, 13);
        g.fillStyle(rune, 0.16).fillCircle(width / 2, height / 2, 3);
        g.fillStyle(0xffffff, 0.08).fillTriangle(width / 2, 5, width - 8, height / 2, width / 2, height / 2);
      });
    };

    makeTile('tile_normal', COLORS.TILE_NORMAL, COLORS.TILE_BORDER, COLORS.TILE_GLOW, COLORS.OBELISK_GLOW, 0.18);
    makeTile('tile_hover', 0x234861, COLORS.TILE_BORDER_H, COLORS.OBELISK_GLOW, COLORS.GOLD, 0.26);
    makeTile('tile_move', COLORS.TILE_MOVE, 0x69c7ff, 0x2f77c0, COLORS.PM_COLOR, 0.24);
    makeTile('tile_spell', COLORS.TILE_SPELL, COLORS.CORAL, 0x7e3142, COLORS.CORAL, 0.26);
    makeTile('tile_echo', 0x211f42, COLORS.ECHO_ALT, 0x40226a, COLORS.ECHO, 0.28);

    this.tex('tile_blocked', width, height + 18, g => {
      g.fillStyle(COLORS.SHADOW, 0.55).fillEllipse(width / 2, height / 2 + 12, width * 0.78, height * 0.42);
      this.fillDiamond(g, width, height, 0x091119, 1);
      this.fillDiamond(g, width, height, 0x131d26, 0.96, 3);
      this.strokeDiamond(g, width, height, 0x375063, 0.9, 0, 2);
      g.fillStyle(0x263949, 1).fillTriangle(width / 2, 4, width - 18, height / 2, width / 2 + 4, height - 6);
      g.fillStyle(0x1f2f3a, 1).fillTriangle(width / 2, 4, 18, height / 2, width / 2 - 2, height - 10);
      g.lineStyle(2, COLORS.OBELISK_GLOW, 0.18);
      g.lineBetween(width / 2, 7, width / 2 + 10, height / 2);
      g.lineBetween(width / 2 + 10, height / 2, width / 2 - 6, height - 8);
      g.lineBetween(width / 2 - 6, height - 8, width / 2 - 14, height / 2 + 2);
    });

    this.tex('obelisk', 48, 96, g => {
      g.fillStyle(COLORS.SHADOW, 0.42).fillEllipse(24, 84, 34, 10);
      g.fillStyle(0x102231, 1).fillRoundedRect(12, 72, 24, 14, 5);
      g.fillStyle(COLORS.OBELISK, 1).fillRoundedRect(16, 28, 16, 44, 5);
      g.fillStyle(0x5e93b4, 1).fillTriangle(16, 28, 32, 28, 24, 10);
      g.fillStyle(COLORS.OBELISK_GLOW, 0.28).fillTriangle(18, 29, 30, 29, 24, 14);
      g.lineStyle(2, COLORS.OBELISK_GLOW, 0.9).strokeTriangle(18, 29, 30, 29, 24, 14);
      g.lineStyle(1, 0xffffff, 0.32);
      g.lineBetween(24, 16, 24, 60);
      g.lineBetween(20, 44, 28, 44);
    });
  }

  private makeCharacterTextures(): void {
    this.makePlayerSprite();
    this.makeBasicEnemySprite();
    this.makeRangeEnemySprite();
    this.makeTankEnemySprite();
  }

  private makePlayerSprite(): void {
    this.tex('char_player', 56, 80, g => {
      g.fillStyle(0x000000, 0.28).fillEllipse(28, 74, 32, 10);
      g.lineStyle(2, COLORS.GOLD, 0.45).strokeCircle(28, 18, 12);
      g.lineStyle(1, COLORS.ECHO, 0.6).strokeCircle(28, 18, 16);
      g.fillStyle(0x11253a, 1).fillTriangle(10, 72, 28, 30, 46, 72);
      g.fillStyle(COLORS.PLAYER, 0.3).fillTriangle(14, 68, 28, 36, 42, 68);
      g.fillStyle(0x1a3550, 1).fillRoundedRect(20, 34, 16, 24, 6);
      g.fillStyle(0xffffff, 0.9).fillCircle(28, 18, 10);
      g.fillStyle(0xd6ecff, 1).fillCircle(28, 18, 8);
      g.fillStyle(0x183040, 1).fillRoundedRect(22, 14, 12, 8, 3);
      g.fillStyle(COLORS.PLAYER_CORE, 0.8).fillRect(24, 16, 8, 2);
      g.fillStyle(COLORS.GOLD, 0.85).fillTriangle(18, 36, 28, 26, 38, 36);
      g.lineStyle(3, COLORS.GOLD, 0.9).lineBetween(39, 48, 47, 22);
      g.fillStyle(COLORS.ECHO, 1).fillCircle(47, 20, 4);
      g.fillStyle(COLORS.PLAYER_CORE, 0.35).fillCircle(47, 20, 7);
      g.lineStyle(1, 0xffffff, 0.18).strokeEllipse(28, 74, 26, 6);
    });
  }

  private makeBasicEnemySprite(): void {
    this.tex('char_enemy_basic', 54, 80, g => {
      g.fillStyle(0x000000, 0.3).fillEllipse(27, 74, 30, 10);
      g.fillStyle(0x1c1018, 1).fillTriangle(8, 72, 27, 28, 46, 72);
      g.fillStyle(0x5a1f2e, 1).fillTriangle(12, 68, 27, 34, 42, 68);
      g.fillStyle(0x2f1520, 1).fillRoundedRect(18, 34, 18, 22, 6);
      g.fillStyle(COLORS.ENEMY_BASIC, 0.9).fillTriangle(27, 10, 18, 26, 36, 26);
      g.fillStyle(0x1b0c11, 1).fillTriangle(27, 14, 20, 25, 34, 25);
      g.fillStyle(0xffece8, 1).fillCircle(23, 20, 2.1).fillCircle(31, 20, 2.1);
      g.fillStyle(COLORS.ENEMY_BASIC, 1).fillCircle(23, 20, 1.2).fillCircle(31, 20, 1.2);
      g.lineStyle(2, COLORS.ENEMY_BASIC, 0.5).lineBetween(27, 28, 27, 58);
      g.lineStyle(1, 0xffffff, 0.14).strokeEllipse(27, 74, 24, 6);
    });
  }

  private makeRangeEnemySprite(): void {
    this.tex('char_enemy_range', 56, 82, g => {
      g.fillStyle(0x000000, 0.3).fillEllipse(28, 76, 30, 10);
      g.fillStyle(0x21151c, 1).fillTriangle(10, 74, 28, 30, 46, 74);
      g.fillStyle(0x5d3524, 1).fillRoundedRect(20, 34, 16, 22, 6);
      g.fillStyle(COLORS.ENEMY_RANGE, 0.92).fillCircle(28, 20, 10);
      g.fillStyle(0x241513, 1).fillCircle(28, 20, 7);
      g.lineStyle(2, COLORS.ENEMY_RANGE, 0.9).strokeCircle(36, 30, 11);
      g.lineStyle(1, 0xffffff, 0.36).lineBetween(29, 20, 43, 34);
      g.lineStyle(2, COLORS.ENEMY_RANGE, 0.9).lineBetween(38, 34, 46, 46);
      g.fillStyle(COLORS.ENEMY_RANGE, 0.5).fillTriangle(16, 62, 28, 44, 40, 62);
      g.lineStyle(1, 0xffffff, 0.14).strokeEllipse(28, 76, 24, 6);
    });
  }

  private makeTankEnemySprite(): void {
    this.tex('char_enemy_tank', 66, 88, g => {
      g.fillStyle(0x000000, 0.34).fillEllipse(33, 82, 38, 12);
      g.fillStyle(0x17111d, 1).fillRoundedRect(13, 34, 40, 34, 8);
      g.fillStyle(0x342242, 1).fillRoundedRect(17, 38, 32, 26, 7);
      g.fillStyle(COLORS.ENEMY_TANK, 0.9).fillCircle(33, 22, 13);
      g.fillStyle(0x1e1526, 1).fillCircle(33, 22, 9);
      g.fillStyle(COLORS.ENEMY_TANK, 0.85).fillCircle(33, 22, 4);
      g.fillStyle(0xffffff, 0.22).fillCircle(33, 20, 2.5);
      g.fillStyle(0x43344d, 1).fillRoundedRect(7, 42, 10, 18, 4);
      g.fillStyle(0x43344d, 1).fillRoundedRect(49, 42, 10, 18, 4);
      g.lineStyle(2, COLORS.ENEMY_TANK, 0.55).lineBetween(25, 52, 41, 52);
      g.lineStyle(1, 0xffffff, 0.14).strokeEllipse(33, 82, 30, 7);
    });
  }

  private makePortraitTextures(): void {
    this.makeGuardianPortrait();
    this.makeRaiderPortrait();
    this.makeSeerPortrait();
    this.makeColossusPortrait();
  }

  private makeGuardianPortrait(): void {
    this.tex('portrait_guardian', 260, 310, g => {
      g.fillStyle(COLORS.ECHO, 0.08).fillCircle(132, 108, 88);
      g.fillStyle(COLORS.GOLD, 0.05).fillCircle(132, 108, 112);
      g.lineStyle(4, COLORS.GOLD, 0.38).strokeCircle(132, 108, 64);
      g.lineStyle(2, COLORS.ECHO, 0.55).strokeCircle(132, 108, 84);
      g.fillStyle(0x102235, 1).fillTriangle(44, 290, 130, 116, 220, 290);
      g.fillStyle(0x17344d, 1).fillTriangle(60, 286, 130, 128, 206, 286);
      g.fillStyle(0xffffff, 0.95).fillCircle(132, 102, 36);
      g.fillStyle(0xd8eeff, 1).fillCircle(132, 102, 31);
      g.fillStyle(0x193043, 1).fillRoundedRect(106, 88, 52, 28, 8);
      g.fillStyle(COLORS.PLAYER_CORE, 0.92).fillRect(114, 98, 36, 5);
      g.fillStyle(COLORS.GOLD, 0.9).fillTriangle(84, 160, 132, 124, 180, 160);
      g.fillStyle(0x294865, 1).fillRoundedRect(102, 162, 60, 68, 14);
      g.lineStyle(6, COLORS.GOLD, 0.92).lineBetween(194, 214, 230, 82);
      g.fillStyle(COLORS.ECHO, 1).fillCircle(234, 70, 14);
      g.fillStyle(COLORS.PLAYER_CORE, 0.24).fillCircle(234, 70, 28);
      g.lineStyle(3, COLORS.ECHO, 0.6).strokeCircle(234, 70, 24);
    });
  }

  private makeRaiderPortrait(): void {
    this.tex('portrait_raider', 220, 250, g => {
      g.fillStyle(COLORS.ENEMY_BASIC, 0.08).fillCircle(110, 94, 74);
      g.fillStyle(0x1e1016, 1).fillTriangle(38, 238, 110, 64, 182, 238);
      g.fillStyle(0x4e1928, 1).fillTriangle(50, 232, 110, 84, 170, 232);
      g.fillStyle(COLORS.ENEMY_BASIC, 0.92).fillTriangle(110, 34, 76, 96, 144, 96);
      g.fillStyle(0x1b0d12, 1).fillTriangle(110, 44, 84, 90, 136, 90);
      g.fillStyle(0xfff1ed, 1).fillCircle(97, 79, 4).fillCircle(123, 79, 4);
      g.fillStyle(COLORS.ENEMY_BASIC, 1).fillCircle(97, 79, 2.2).fillCircle(123, 79, 2.2);
      g.lineStyle(3, COLORS.ENEMY_BASIC, 0.52).lineBetween(110, 98, 110, 184);
    });
  }

  private makeSeerPortrait(): void {
    this.tex('portrait_seer', 220, 250, g => {
      g.fillStyle(COLORS.ENEMY_RANGE, 0.08).fillCircle(108, 96, 70);
      g.fillStyle(0x1f1417, 1).fillTriangle(38, 240, 108, 74, 182, 240);
      g.fillStyle(0x5b321f, 1).fillRoundedRect(82, 116, 52, 70, 16);
      g.fillStyle(COLORS.ENEMY_RANGE, 0.92).fillCircle(108, 82, 30);
      g.fillStyle(0x221614, 1).fillCircle(108, 82, 22);
      g.lineStyle(4, COLORS.ENEMY_RANGE, 0.9).strokeCircle(154, 118, 34);
      g.lineStyle(2, 0xffffff, 0.34).lineBetween(108, 82, 170, 132);
      g.lineStyle(4, COLORS.ENEMY_RANGE, 0.84).lineBetween(158, 134, 182, 178);
      g.fillStyle(COLORS.ENEMY_RANGE, 0.34).fillTriangle(66, 208, 108, 136, 150, 208);
    });
  }

  private makeColossusPortrait(): void {
    this.tex('portrait_colossus', 240, 260, g => {
      g.fillStyle(COLORS.ENEMY_TANK, 0.08).fillCircle(120, 98, 78);
      g.fillStyle(0x18131d, 1).fillRoundedRect(52, 90, 136, 120, 26);
      g.fillStyle(0x352541, 1).fillRoundedRect(66, 102, 108, 92, 22);
      g.fillStyle(COLORS.ENEMY_TANK, 0.9).fillCircle(120, 64, 40);
      g.fillStyle(0x221829, 1).fillCircle(120, 64, 28);
      g.fillStyle(COLORS.ENEMY_TANK, 0.88).fillCircle(120, 64, 12);
      g.fillStyle(0xffffff, 0.2).fillCircle(120, 58, 6);
      g.fillStyle(0x44364b, 1).fillRoundedRect(34, 112, 28, 54, 10);
      g.fillStyle(0x44364b, 1).fillRoundedRect(178, 112, 28, 54, 10);
      g.lineStyle(5, COLORS.ENEMY_TANK, 0.58).lineBetween(86, 154, 154, 154);
      g.lineStyle(2, COLORS.ECHO, 0.2).lineBetween(120, 30, 120, 220);
    });
  }

  private makeSpellIcons(): void {
    const size = 50;

    const drawBase = (g: Phaser.GameObjects.Graphics, fill: number, stroke: number): void => {
      g.fillStyle(fill, 1).fillRoundedRect(0, 0, size, size, 12);
      g.fillStyle(0xffffff, 0.06).fillRoundedRect(2, 2, size - 4, 14, 9);
      g.lineStyle(1.5, stroke, 1).strokeRoundedRect(0.5, 0.5, size - 1, size - 1, 12);
    };

    this.tex('icon_strike', size, size, g => {
      drawBase(g, 0x152736, COLORS.ECHO);
      g.lineStyle(4, 0xb4ecff, 0.95).lineBetween(16, 36, 35, 14);
      g.lineStyle(2, 0xffffff, 0.32).lineBetween(18, 39, 38, 20);
      g.fillStyle(COLORS.ECHO, 0.95).fillCircle(35, 14, 5);
    });

    this.tex('icon_overload', size, size, g => {
      drawBase(g, 0x33250b, COLORS.GOLD);
      g.fillStyle(COLORS.GOLD, 1).fillTriangle(30, 8, 39, 25, 25, 25);
      g.fillTriangle(25, 22, 19, 43, 31, 27);
      g.fillStyle(0xffffff, 0.24).fillCircle(30, 14, 6);
    });

    this.tex('icon_mend', size, size, g => {
      drawBase(g, 0x0b2f26, COLORS.LOOT_HEAL);
      g.fillStyle(COLORS.LOOT_HEAL, 1).fillRoundedRect(21, 9, 8, 32, 3);
      g.fillRoundedRect(9, 21, 32, 8, 3);
      g.lineStyle(2, 0xffffff, 0.24).strokeCircle(25, 25, 13);
    });

    this.tex('icon_repulse', size, size, g => {
      drawBase(g, 0x24123a, COLORS.ECHO_ALT);
      g.fillStyle(COLORS.ECHO_ALT, 1).fillCircle(25, 25, 5);
      g.fillTriangle(25, 7, 31, 19, 19, 19);
      g.fillTriangle(25, 43, 31, 31, 19, 31);
      g.fillTriangle(7, 25, 19, 19, 19, 31);
      g.fillTriangle(43, 25, 31, 19, 31, 31);
    });
  }

  private makeFxTextures(): void {
    this.tex('particle', 8, 8, g => {
      g.fillStyle(COLORS.WHITE, 1).fillCircle(4, 4, 3.5);
    });

    this.tex('particle_soft', 18, 18, g => {
      g.fillStyle(COLORS.WHITE, 0.16).fillCircle(9, 9, 8);
      g.fillStyle(COLORS.WHITE, 0.62).fillCircle(9, 9, 4);
    });

    this.tex('fx_ring', 56, 56, g => {
      g.lineStyle(3, COLORS.ECHO, 0.82).strokeCircle(28, 28, 21);
      g.lineStyle(1, COLORS.WHITE, 0.5).strokeCircle(28, 28, 13);
    });

    this.tex('echo_glow', 46, 24, g => {
      g.fillStyle(COLORS.ECHO, 0.18).fillEllipse(23, 12, 40, 16);
      g.fillStyle(COLORS.ECHO_ALT, 0.22).fillEllipse(23, 12, 22, 8);
    });

    this.tex('echo_core', 30, 30, g => {
      g.lineStyle(2, COLORS.ECHO_ALT, 0.9).strokeCircle(15, 15, 9);
      g.lineStyle(1, COLORS.ECHO, 0.95);
      g.lineBetween(15, 4, 15, 26);
      g.lineBetween(4, 15, 26, 15);
      g.lineBetween(8, 8, 22, 22);
      g.lineBetween(22, 8, 8, 22);
      g.fillStyle(COLORS.ECHO, 0.95).fillCircle(15, 15, 3);
    });
  }

  private makeLootTextures(): void {
    this.tex('loot_beam', 24, 110, g => {
      g.fillStyle(COLORS.WHITE, 0.04).fillRoundedRect(10, 6, 4, 98, 2);
      g.fillStyle(COLORS.WHITE, 0.1).fillRoundedRect(7, 10, 10, 90, 4);
      g.fillStyle(COLORS.WHITE, 0.18).fillRoundedRect(4, 18, 16, 74, 5);
    });

    this.tex('loot_potion', 28, 32, g => {
      g.fillStyle(COLORS.SHADOW, 0.36).fillEllipse(14, 28, 16, 6);
      g.fillStyle(0x11352a, 1).fillRoundedRect(7, 10, 14, 16, 6);
      g.fillStyle(COLORS.LOOT_HEAL, 0.88).fillRoundedRect(8, 12, 12, 12, 5);
      g.fillStyle(0xe4ffef, 0.72).fillRoundedRect(11, 13, 4, 8, 2);
      g.fillStyle(0xb88955, 1).fillRect(11, 7, 6, 4);
      g.fillStyle(0xead8a0, 0.82).fillRect(10, 5, 8, 3);
    });

    this.tex('loot_charge', 28, 32, g => {
      g.fillStyle(COLORS.SHADOW, 0.36).fillEllipse(14, 28, 16, 6);
      g.fillStyle(0x34270a, 1).fillRoundedRect(7, 10, 14, 16, 6);
      g.fillStyle(COLORS.LOOT_PA, 0.9).fillRoundedRect(8, 12, 12, 12, 5);
      g.fillStyle(0xfff2c1, 0.86).fillTriangle(15, 11, 19, 19, 13, 19);
      g.fillTriangle(13, 18, 10, 25, 16, 18);
    });

    this.tex('loot_resonance', 30, 34, g => {
      g.fillStyle(COLORS.SHADOW, 0.36).fillEllipse(15, 30, 18, 6);
      g.fillStyle(0x241236, 1).fillCircle(15, 17, 10);
      g.lineStyle(2, COLORS.LOOT_ECHO, 0.95).strokeCircle(15, 17, 8);
      g.lineStyle(1, COLORS.ECHO, 0.95);
      g.lineBetween(15, 7, 15, 27);
      g.lineBetween(5, 17, 25, 17);
      g.lineBetween(8, 10, 22, 24);
      g.lineBetween(22, 10, 8, 24);
      g.fillStyle(COLORS.ECHO, 1).fillCircle(15, 17, 3);
    });
  }

  private makeUiTextures(): void {
    this.tex('menu_sigil', 320, 320, g => {
      g.lineStyle(2, COLORS.ECHO, 0.18).strokeCircle(160, 160, 124);
      g.lineStyle(4, COLORS.GOLD, 0.22).strokeCircle(160, 160, 96);
      g.lineStyle(2, COLORS.ECHO_ALT, 0.2).strokeCircle(160, 160, 72);
      for (let i = 0; i < 8; i++) {
        const angle = Phaser.Math.DegToRad(i * 45);
        const inner = new Phaser.Math.Vector2(160, 160).add(new Phaser.Math.Vector2(Math.cos(angle) * 52, Math.sin(angle) * 52));
        const outer = new Phaser.Math.Vector2(160, 160).add(new Phaser.Math.Vector2(Math.cos(angle) * 122, Math.sin(angle) * 122));
        g.lineStyle(2, i % 2 === 0 ? COLORS.ECHO : COLORS.GOLD, 0.2);
        g.lineBetween(inner.x, inner.y, outer.x, outer.y);
      }
      g.lineStyle(2, COLORS.ECHO, 0.16);
      g.lineBetween(36, 160, 284, 160);
      g.lineBetween(160, 36, 160, 284);
    });

    this.tex('menu_shard', 42, 90, g => {
      g.fillStyle(COLORS.ECHO, 0.12).fillTriangle(21, 2, 38, 68, 16, 88);
      g.lineStyle(2, COLORS.ECHO, 0.38).strokeTriangle(21, 2, 38, 68, 16, 88);
      g.lineStyle(1, COLORS.WHITE, 0.16).lineBetween(21, 10, 27, 60);
    });
  }
}
