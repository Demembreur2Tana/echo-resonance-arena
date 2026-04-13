import Phaser from 'phaser';
import { GRID, COLORS, PLAYER_STATS, ENEMY_STATS, FONTS } from '../config';
import { Spell, PLAYER_SPELLS, ENEMY_SPELLS } from './Spell';

export function gridToScreen(gx: number, gy: number): { x: number; y: number } {
  return {
    x: GRID.ORIGIN_X + (gx - gy) * GRID.TILE_W / 2,
    y: GRID.ORIGIN_Y + (gx + gy) * GRID.TILE_H / 2,
  };
}

export function screenToGrid(sx: number, sy: number): { gx: number; gy: number } {
  const rx = sx - GRID.ORIGIN_X;
  const ry = sy - GRID.ORIGIN_Y;
  const tw = GRID.TILE_W / 2;
  const th = GRID.TILE_H / 2;

  return {
    gx: Math.round((rx / tw + ry / th) / 2),
    gy: Math.round((ry / th - rx / tw) / 2),
  };
}

const CHAR_H = 74;

export class BaseCharacter {
  scene: Phaser.Scene;
  gx: number;
  gy: number;

  hp: number;
  maxHp: number;
  pa: number;
  maxPa: number;
  pm: number;
  maxPm: number;

  spells: Spell[];
  cooldowns: Map<string, number> = new Map();
  label = 'Character';

  private selectionColor: number;
  private container: Phaser.GameObjects.Container;
  private sprite: Phaser.GameObjects.Image;
  private hpGfx: Phaser.GameObjects.Graphics;
  private labelText: Phaser.GameObjects.Text;
  private selGfx: Phaser.GameObjects.Graphics;

  constructor(
    scene: Phaser.Scene,
    gx: number,
    gy: number,
    textureKey: string,
    maxHp: number,
    maxPa: number,
    maxPm: number,
    spells: Spell[],
    selectionColor: number,
  ) {
    this.scene = scene;
    this.gx = gx;
    this.gy = gy;
    this.hp = this.maxHp = maxHp;
    this.pa = this.maxPa = maxPa;
    this.pm = this.maxPm = maxPm;
    this.spells = spells;
    this.selectionColor = selectionColor;

    const pos = this.screenPos();
    this.container = scene.add.container(pos.x, pos.y);

    this.sprite = scene.add.image(0, GRID.TILE_H / 2 + 2, textureKey).setOrigin(0.5, 1);
    this.container.add(this.sprite);

    this.selGfx = scene.add.graphics();
    this.container.add(this.selGfx);
    this.setSelected(false);

    this.hpGfx = scene.add.graphics();
    this.container.add(this.hpGfx);

    this.labelText = scene.add.text(0, -CHAR_H + GRID.TILE_H / 2 - 8, '', {
      fontSize: '10px',
      fontFamily: FONTS.UI,
      color: '#d8efff',
      stroke: '#021018',
      strokeThickness: 2,
    }).setOrigin(0.5, 1);
    this.container.add(this.labelText);

    this.refreshHpBar();
    this.updateDepth();
    this.startIdleTween();
  }

  private screenPos(): { x: number; y: number } {
    return gridToScreen(this.gx, this.gy);
  }

  private startIdleTween(): void {
    this.scene.tweens.add({
      targets: this.sprite,
      y: GRID.TILE_H / 2,
      duration: 860 + Phaser.Math.Between(0, 220),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  updateDepth(): void {
    this.container.setDepth((this.gx + this.gy) * 2 + 1);
  }

  moveTo(newGx: number, newGy: number, onComplete?: () => void): void {
    this.gx = newGx;
    this.gy = newGy;
    const pos = this.screenPos();

    this.scene.tweens.add({
      targets: this.container,
      x: pos.x,
      y: pos.y,
      duration: 220,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.updateDepth();
        onComplete?.();
      },
    });
  }

  takeDamage(amount: number): boolean {
    this.hp = Math.max(0, this.hp - amount);
    this.refreshHpBar();
    this.flashSprite(0xffffff, true);

    if (!this.isAlive()) {
      this.scene.tweens.add({
        targets: this.container,
        alpha: 0,
        y: this.container.y - 20,
        duration: 400,
        onComplete: () => this.container.destroy(),
      });
    }

    return !this.isAlive();
  }

  heal(amount: number): void {
    this.hp = Math.min(this.maxHp, this.hp + amount);
    this.refreshHpBar();
    this.flashSprite(COLORS.HEALTEXT);
  }

  isAlive(): boolean {
    return this.hp > 0;
  }

  startTurn(): void {
    this.pa = this.maxPa;
    this.pm = this.maxPm;
    this.tickCooldowns();
  }

  tickCooldowns(): void {
    this.cooldowns.forEach((value, key) => {
      const next = value - 1;
      if (next <= 0) this.cooldowns.delete(key);
      else this.cooldowns.set(key, next);
    });
  }

  spellOnCooldown(id: string): boolean {
    return (this.cooldowns.get(id) ?? 0) > 0;
  }

  useSpell(spell: Spell): void {
    this.pa -= spell.paCost;
    if (spell.cooldown > 0) this.cooldowns.set(spell.id, spell.cooldown);
  }

  setSelected(selected: boolean): void {
    this.selGfx.clear();
    if (!selected) return;

    this.selGfx.fillStyle(this.selectionColor, 0.11);
    this.selGfx.fillEllipse(0, GRID.TILE_H / 2 + 2, GRID.TILE_W * 0.82, GRID.TILE_H * 0.48);
    this.selGfx.lineStyle(2, this.selectionColor, 0.95);
    this.selGfx.strokeEllipse(0, GRID.TILE_H / 2 + 2, GRID.TILE_W * 0.88, GRID.TILE_H * 0.54);
    this.selGfx.lineStyle(1, 0xffffff, 0.32);
    this.selGfx.strokeEllipse(0, GRID.TILE_H / 2 + 2, GRID.TILE_W * 0.68, GRID.TILE_H * 0.34);
  }

  private flashSprite(color: number, strong = false): void {
    this.sprite.setTintFill(color);

    this.scene.tweens.add({
      targets: this.sprite,
      scaleX: strong ? 0.92 : 1.06,
      scaleY: strong ? 1.08 : 0.95,
      duration: 90,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.sprite.clearTint();
        this.sprite.setScale(1);
      },
    });
  }

  private refreshHpBar(): void {
    this.hpGfx.clear();

    const barWidth = 42;
    const barHeight = 5;
    const barX = -barWidth / 2;
    const barY = -CHAR_H + GRID.TILE_H / 2 + 4;
    const ratio = this.hp / this.maxHp;
    const color = ratio > 0.4 ? COLORS.HP_FG : COLORS.HP_LOW;

    this.hpGfx.fillStyle(COLORS.HP_BG, 1).fillRoundedRect(barX, barY, barWidth, barHeight, 3);
    this.hpGfx.fillStyle(color, 1).fillRoundedRect(barX, barY, barWidth * ratio, barHeight, 3);
    this.hpGfx.lineStyle(1, COLORS.PANEL_EDGE, 0.8).strokeRoundedRect(barX, barY, barWidth, barHeight, 3);
    this.labelText.setText(this.label);
  }

  setLabelVisible(visible: boolean): void {
    this.labelText.setVisible(visible);
  }

  getContainer(): Phaser.GameObjects.Container {
    return this.container;
  }
}

export class PlayerCharacter extends BaseCharacter {
  constructor(scene: Phaser.Scene, gx: number, gy: number) {
    super(
      scene,
      gx,
      gy,
      'char_player',
      PLAYER_STATS.HP,
      PLAYER_STATS.PA,
      PLAYER_STATS.PM,
      [...PLAYER_SPELLS],
      COLORS.GOLD,
    );
    this.label = 'Sentinel';
  }
}

export type EnemyType = keyof typeof ENEMY_STATS;

export class EnemyCharacter extends BaseCharacter {
  type: EnemyType;

  constructor(scene: Phaser.Scene, gx: number, gy: number, type: EnemyType) {
    const stats = ENEMY_STATS[type];
    const textureKey = type === 'basic'
      ? 'char_enemy_basic'
      : type === 'range'
        ? 'char_enemy_range'
        : 'char_enemy_tank';
    const spells = type === 'basic'
      ? [ENEMY_SPELLS.melee]
      : type === 'range'
        ? [ENEMY_SPELLS.tir]
        : [ENEMY_SPELLS.ecrasement];
    const selectionColor = type === 'basic'
      ? COLORS.ENEMY_BASIC
      : type === 'range'
        ? COLORS.ENEMY_RANGE
        : COLORS.ENEMY_TANK;

    super(scene, gx, gy, textureKey, stats.HP, stats.PA, stats.PM, spells, selectionColor);
    this.type = type;
    this.label = stats.label;
  }
}
