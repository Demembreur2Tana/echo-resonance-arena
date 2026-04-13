import Phaser from 'phaser';
import {
  WIDTH,
  GRID,
  COLORS,
  FONTS,
  HUD_Y,
  ENEMY_STATS,
} from '../config';
import {
  BaseCharacter,
  PlayerCharacter,
  EnemyCharacter,
  EnemyType,
  gridToScreen,
  screenToGrid,
} from '../objects/Character';
import { Spell } from '../objects/Spell';
import { bfsDistances, bfsNextStep, manhattan } from '../utils/Pathfinding';
import SoundManager from '../utils/SoundManager';
import GameHUD from '../ui/GameHUD';

type Phase = 'player' | 'animating' | 'win' | 'lose';
type SelectMode = 'move' | 'spell';

interface WaveSetup {
  type: EnemyType;
  gx: number;
  gy: number;
}

interface EchoZone {
  gx: number;
  gy: number;
  effect: Spell['effect']['type'];
  power: number;
  pushDist: number;
  glow: Phaser.GameObjects.Image;
  core: Phaser.GameObjects.Image;
}

type DropKind = 'potion' | 'charge' | 'resonance';

interface DroppedItem {
  gx: number;
  gy: number;
  kind: DropKind;
  beam: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
  icon: Phaser.GameObjects.Image;
}

const WAVES: WaveSetup[][] = [
  [{ type: 'basic', gx: 7, gy: 1 }, { type: 'basic', gx: 8, gy: 4 }],
  [{ type: 'basic', gx: 7, gy: 1 }, { type: 'range', gx: 8, gy: 2 }, { type: 'basic', gx: 9, gy: 5 }],
  [{ type: 'range', gx: 7, gy: 0 }, { type: 'range', gx: 9, gy: 3 }, { type: 'basic', gx: 8, gy: 6 }, { type: 'tank', gx: 6, gy: 1 }],
];

const FIXED_BLOCKED: Array<[number, number]> = [
  [3, 2], [3, 3], [5, 5], [6, 6], [4, 0], [7, 7], [2, 6], [8, 3],
];

export default class GameScene extends Phaser.Scene {
  private blocked!: boolean[][];
  private tileSprites!: Phaser.GameObjects.Image[][];

  private player!: PlayerCharacter;
  private enemies: EnemyCharacter[] = [];

  private phase: Phase = 'animating';
  private wave = 0;
  private totalScore = 0;
  private sfx!: SoundManager;
  private hud!: GameHUD;

  private selectMode: SelectMode | null = null;
  private selectedSpell: Spell | null = null;
  private moveCosts = new Map<string, number>();
  private reachableCells = new Set<string>();
  private spellCells = new Set<string>();
  private hoveredCell: { gx: number; gy: number } | null = null;

  private fxEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private echoes = new Map<string, EchoZone>();
  private drops = new Map<string, DroppedItem>();
  private lootCounts: Record<DropKind, number> = {
    potion: 0,
    charge: 0,
    resonance: 0,
  };
  private echoBonus = 0;

  constructor() {
    super({ key: 'GameScene' });
  }

  create(): void {
    this.phase = 'animating';
    this.wave = 0;
    this.totalScore = 0;
    this.enemies = [];
    this.echoes.clear();
    this.drops.clear();
    this.lootCounts = { potion: 0, charge: 0, resonance: 0 };
    this.echoBonus = 0;

    this.sfx = new SoundManager();
    this.sfx.attachUnlock(this);
    this.sfx.startMusic();

    this.buildBackdrop();
    this.buildGrid();
    this.buildObstacleProps();

    this.player = new PlayerCharacter(this, 1, 5);
    this.player.setLabelVisible(true);

    this.hud = new GameHUD(
      this,
      this.player,
      idx => this.selectSpellButton(idx),
      () => this.endPlayerTurn(),
    );

    this.player.spells.forEach((_, i) => {
      this.input.keyboard?.on(`keydown-${i + 1}`, () => {
        if (this.phase === 'player') this.selectSpellButton(i);
      });
    });

    this.input.keyboard?.on('keydown-ENTER', () => {
      if (this.phase === 'player') this.endPlayerTurn();
    });

    this.input.keyboard?.on('keydown-ESC', () => {
      if (this.phase === 'player') this.cancelSpellSelection();
    });

    this.fxEmitter = this.add.particles(0, 0, 'particle_soft', {
      speed: { min: 40, max: 180 },
      lifespan: 420,
      scale: { start: 0.8, end: 0 },
      alpha: { start: 0.9, end: 0 },
      quantity: 1,
      emitting: false,
    }).setDepth(650);

    this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => this.onGridClick(ptr.x, ptr.y));
    this.input.on('pointermove', (ptr: Phaser.Input.Pointer) => this.onGridHover(ptr.x, ptr.y));

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.clearEchoes();
      this.clearDrops();
      this.sfx.stopMusic();
    });

    this.loadWave(this.wave);
    this.beginPlayerTurn();
  }

  private currentWaveNumber(): number {
    return this.wave + 1;
  }

  private keyOf(gx: number, gy: number): string {
    return `${gx},${gy}`;
  }

  private lootSummary(): string {
    return `Loot H${this.lootCounts.potion} P${this.lootCounts.charge} E${this.lootCounts.resonance}+${this.echoBonus}`;
  }

  private refreshHUD(): void {
    this.hud.refresh(this.currentWaveNumber(), this.totalScore, this.lootSummary());
  }

  private buildBackdrop(): void {
    this.add.rectangle(WIDTH / 2, HUD_Y / 2, WIDTH, HUD_Y, COLORS.BG).setDepth(-20);

    const gradient = this.add.graphics();
    gradient.fillGradientStyle(0x051019, 0x07121b, 0x122d47, 0x0a1824, 1);
    gradient.fillRect(0, 0, WIDTH, HUD_Y);
    gradient.setDepth(-19);

    this.add.ellipse(WIDTH / 2, 28, 980, 130, 0x000000, 0.18).setDepth(-18);

    this.add.image(WIDTH - 156, 124, 'menu_sigil')
      .setDepth(-18)
      .setScale(0.7)
      .setAlpha(0.18)
      .setTint(COLORS.ECHO)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.add.ellipse(WIDTH / 2, HUD_Y / 2 + 12, 700, 286, COLORS.ECHO, 0.05).setDepth(-18);
    this.add.ellipse(WIDTH / 2, HUD_Y / 2 + 12, 570, 208, COLORS.GOLD, 0.025).setDepth(-18);

    const ruins = this.add.graphics().setDepth(-18);
    ruins.fillStyle(0x08131d, 0.9);
    ruins.fillTriangle(0, HUD_Y - 12, 0, 80, 192, HUD_Y - 28);
    ruins.fillTriangle(WIDTH, HUD_Y - 12, WIDTH, 96, WIDTH - 192, HUD_Y - 28);
    ruins.fillStyle(0x102131, 0.94);
    ruins.fillRoundedRect(62, 72, 34, 186, 14);
    ruins.fillRoundedRect(WIDTH - 96, 72, 34, 186, 14);
    ruins.fillRoundedRect(106, 118, 18, 126, 8);
    ruins.fillRoundedRect(WIDTH - 124, 118, 18, 126, 8);
    ruins.fillStyle(0x1a3246, 0.65);
    ruins.fillTriangle(182, 54, 400, 138, 618, 54);
    ruins.fillStyle(COLORS.ECHO, 0.06);
    ruins.fillTriangle(230, 72, 400, 132, 570, 72);

    const halo = this.add.circle(624, 126, 98, COLORS.GOLD, 0.04)
      .setDepth(-17)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({
      targets: halo,
      alpha: { from: 0.03, to: 0.08 },
      scale: { from: 0.94, to: 1.03 },
      duration: 2600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const lines = this.add.graphics().setDepth(-17);
    lines.lineStyle(1, COLORS.TILE_BORDER, 0.16);
    for (let d = -8; d < 28; d++) {
      lines.lineBetween(d * 42, 0, d * 42 + 620, HUD_Y + 30);
      lines.lineBetween(d * 42, 0, d * 42 - 620, HUD_Y + 30);
    }

    const mist = this.add.graphics().setDepth(-16);
    mist.fillStyle(COLORS.ECHO, 0.04).fillEllipse(WIDTH / 2, 296, 620, 92);
    mist.fillStyle(COLORS.GOLD, 0.025).fillEllipse(WIDTH / 2, 286, 490, 72);

    this.add.particles(0, 0, 'particle_soft', {
      x: { min: 90, max: WIDTH - 90 },
      y: { min: 30, max: HUD_Y - 20 },
      frequency: 260,
      lifespan: 2200,
      speedY: { min: -14, max: -32 },
      speedX: { min: -8, max: 8 },
      scale: { start: 0.18, end: 0.5 },
      alpha: { start: 0.12, end: 0 },
      tint: [COLORS.ECHO, COLORS.GOLD, COLORS.WHITE],
      blendMode: Phaser.BlendModes.ADD,
    }).setDepth(-16);
  }

  private buildGrid(): void {
    this.blocked = Array.from({ length: GRID.COLS }, () => Array(GRID.ROWS).fill(false));
    this.tileSprites = [];

    FIXED_BLOCKED.forEach(([gx, gy]) => { this.blocked[gx][gy] = true; });

    const base = this.add.graphics().setDepth(-12);
    const boardCenterX = WIDTH / 2;
    const boardCenterY = 244;
    const boardWidth = 590;
    const boardHeight = 248;
    base.fillStyle(0x000000, 0.28).fillEllipse(boardCenterX, boardCenterY + 66, 610, 164);
    base.fillStyle(0x08121b, 1).fillPoints([
      { x: boardCenterX, y: boardCenterY - boardHeight / 2 - 22 },
      { x: boardCenterX + boardWidth / 2 + 26, y: boardCenterY },
      { x: boardCenterX, y: boardCenterY + boardHeight / 2 + 28 },
      { x: boardCenterX - boardWidth / 2 - 26, y: boardCenterY },
    ], true);
    base.fillStyle(0x102131, 0.95).fillPoints([
      { x: boardCenterX, y: boardCenterY - boardHeight / 2 },
      { x: boardCenterX + boardWidth / 2, y: boardCenterY },
      { x: boardCenterX, y: boardCenterY + boardHeight / 2 },
      { x: boardCenterX - boardWidth / 2, y: boardCenterY },
    ], true);
    base.fillStyle(0x183044, 0.76).fillPoints([
      { x: boardCenterX, y: boardCenterY - boardHeight / 2 + 18 },
      { x: boardCenterX + boardWidth / 2 - 38, y: boardCenterY },
      { x: boardCenterX, y: boardCenterY + boardHeight / 2 - 18 },
      { x: boardCenterX - boardWidth / 2 + 38, y: boardCenterY },
    ], true);
    base.lineStyle(3, COLORS.GOLD, 0.18).strokePoints([
      { x: boardCenterX, y: boardCenterY - boardHeight / 2 },
      { x: boardCenterX + boardWidth / 2, y: boardCenterY },
      { x: boardCenterX, y: boardCenterY + boardHeight / 2 },
      { x: boardCenterX - boardWidth / 2, y: boardCenterY },
    ], true);
    base.lineStyle(2, COLORS.ECHO, 0.12);
    base.strokeEllipse(boardCenterX, boardCenterY + 2, 430, 126);
    base.strokeEllipse(boardCenterX, boardCenterY + 2, 336, 92);

    for (let sum = 0; sum < GRID.COLS + GRID.ROWS - 1; sum++) {
      for (let gx = 0; gx < GRID.COLS; gx++) {
        const gy = sum - gx;
        if (gy < 0 || gy >= GRID.ROWS) continue;

        const pos = gridToScreen(gx, gy);
        const texture = this.blocked[gx][gy] ? 'tile_blocked' : 'tile_normal';
        const tile = this.add.image(pos.x, pos.y, texture).setDepth((gx + gy) * 2);

        if (!this.tileSprites[gx]) this.tileSprites[gx] = [];
        this.tileSprites[gx][gy] = tile;
      }
    }
  }

  private buildObstacleProps(): void {
    FIXED_BLOCKED.forEach(([gx, gy]) => {
      const pos = gridToScreen(gx, gy);
      const depth = (gx + gy) * 2 + 1.4;

      const glow = this.add.image(pos.x, pos.y + 4, 'echo_glow')
        .setDepth(depth)
        .setTint(COLORS.OBELISK_GLOW)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.3);

      const obelisk = this.add.image(pos.x, pos.y - 18, 'obelisk').setDepth(depth + 0.1);

      this.tweens.add({
        targets: [glow, obelisk],
        alpha: { from: glow.alpha, to: 0.5 },
        duration: 1400 + (gx + gy) * 20,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      this.tweens.add({
        targets: obelisk,
        y: pos.y - 21,
        duration: 1600 + (gx + gy) * 30,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });
  }

  private loadWave(index: number): void {
    (WAVES[index] ?? []).forEach(entry => {
      const enemy = new EnemyCharacter(this, entry.gx, entry.gy, entry.type);
      enemy.setLabelVisible(true);
      const container = enemy.getContainer();
      const startY = container.y + 18;
      container.setAlpha(0);
      container.y = startY;
      this.tweens.add({
        targets: container,
        alpha: 1,
        y: startY - 18,
        duration: 360,
        ease: 'Cubic.easeOut',
      });
      this.spawnImpactRing(gridToScreen(entry.gx, entry.gy), this.enemyColor(enemy), 0.3);
      this.enemies.push(enemy);
    });
  }

  private beginPlayerTurn(): void {
    const openTurn = (): void => {
      this.phase = 'player';
      this.selectedSpell = null;
      this.selectMode = 'move';
      this.hoveredCell = null;
      this.player.startTurn();
      this.collectCurrentTile();
      this.player.setSelected(true);
      this.hud.setPlayerActive(true);
      this.hud.setSpellSelected(null);
      this.refreshHUD();
      this.hud.showTurnBanner('Cycle Active', '#3ef5cc');
      this.sfx.turnStart();
      this.computeMoveCells();
    };

    if (this.echoes.size > 0) {
      this.phase = 'animating';
      this.resolveEchoes(openTurn);
      return;
    }

    openTurn();
  }

  private endPlayerTurn(): void {
    if (this.phase !== 'player') return;

    this.clearHighlights();
    this.selectedSpell = null;
    this.selectMode = null;
    this.player.setSelected(false);
    this.hud.setPlayerActive(false);
    this.hud.setSpellSelected(null);
    this.startEnemyTurns();
  }

  private cancelSpellSelection(): void {
    this.selectedSpell = null;
    this.selectMode = 'move';
    this.hud.setSpellSelected(null);
    this.computeMoveCells();
    this.refreshHUD();
  }

  private selectSpellButton(idx: number): void {
    if (this.phase !== 'player') return;

    const spell = this.player.spells[idx];
    if (!spell || this.player.pa < spell.paCost || this.player.spellOnCooldown(spell.id)) return;

    if (this.selectedSpell?.id === spell.id) {
      this.cancelSpellSelection();
      return;
    }

    this.selectedSpell = spell;
    this.selectMode = 'spell';
    this.hud.setSpellSelected(idx);
    this.computeSpellCells(spell);
    this.refreshHUD();
  }

  private enemyAt(gx: number, gy: number): EnemyCharacter | undefined {
    return this.enemies.find(enemy => enemy.isAlive() && enemy.gx === gx && enemy.gy === gy);
  }

  private dropAt(gx: number, gy: number): DroppedItem | undefined {
    return this.drops.get(this.keyOf(gx, gy));
  }

  private clearDrops(): void {
    [...this.drops.values()].forEach(drop => {
      drop.beam.destroy();
      drop.glow.destroy();
      drop.icon.destroy();
    });
    this.drops.clear();
  }

  private spawnDrop(enemy: EnemyCharacter): void {
    const dropKind = this.rollDrop(enemy);
    if (!dropKind) return;

    const key = this.keyOf(enemy.gx, enemy.gy);
    if (this.drops.has(key)) return;

    const pos = gridToScreen(enemy.gx, enemy.gy);
    const color = this.dropColor(dropKind);
    const texture = this.dropTexture(dropKind);

    const beam = this.add.image(pos.x, pos.y - 42, 'loot_beam')
      .setDepth((enemy.gx + enemy.gy) * 2 + 0.01)
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.42)
      .setScale(0.9, 0.76);
    const glow = this.add.image(pos.x, pos.y + 6, 'echo_glow')
      .setDepth((enemy.gx + enemy.gy) * 2 + 0.03)
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.32)
      .setScale(0.82);
    const icon = this.add.image(pos.x, pos.y - 2, texture)
      .setDepth((enemy.gx + enemy.gy) * 2 + 0.1)
      .setAlpha(0.96);

    this.tweens.add({
      targets: beam,
      alpha: { from: 0.22, to: 0.62 },
      scaleY: { from: 0.7, to: 0.92 },
      duration: 880,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.tweens.add({
      targets: icon,
      y: pos.y - 6,
      duration: 620,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.tweens.add({
      targets: glow,
      alpha: { from: 0.2, to: 0.64 },
      duration: 760,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.drops.set(key, {
      gx: enemy.gx,
      gy: enemy.gy,
      kind: dropKind,
      beam,
      glow,
      icon,
    });
  }

  private rollDrop(enemy: EnemyCharacter): DropKind | null {
    const roll = Math.random();

    if (enemy.type === 'tank') {
      if (roll < 0.72) return 'resonance';
      if (roll < 0.9) return 'charge';
      return 'potion';
    }

    if (enemy.type === 'range') {
      if (roll < 0.2) return null;
      if (roll < 0.5) return 'charge';
      if (roll < 0.78) return 'resonance';
      return 'potion';
    }

    if (roll < 0.35) return null;
    if (roll < 0.6) return 'potion';
    if (roll < 0.82) return 'charge';
    return 'resonance';
  }

  private dropTexture(kind: DropKind): string {
    if (kind === 'potion') return 'loot_potion';
    if (kind === 'charge') return 'loot_charge';
    return 'loot_resonance';
  }

  private dropColor(kind: DropKind): number {
    if (kind === 'potion') return COLORS.LOOT_HEAL;
    if (kind === 'charge') return COLORS.LOOT_PA;
    return COLORS.LOOT_ECHO;
  }

  private collectCurrentTile(): void {
    this.collectDropAt(this.player.gx, this.player.gy);
  }

  private collectDropAt(gx: number, gy: number): void {
    const drop = this.dropAt(gx, gy);
    if (!drop) return;

    this.lootCounts[drop.kind]++;
    const pos = gridToScreen(gx, gy);

    if (drop.kind === 'potion') {
      this.player.heal(18);
      this.floatText(pos, '+18 HP', COLORS.LOOT_HEAL);
      this.sfx.itemPickup();
    } else if (drop.kind === 'charge') {
      if (this.player.pa < this.player.maxPa) {
        this.player.pa = Math.min(this.player.maxPa, this.player.pa + 1);
        this.floatText(pos, '+1 PA', COLORS.LOOT_PA);
      } else {
        this.player.pm = Math.min(this.player.maxPm, this.player.pm + 1);
        this.floatText(pos, '+1 PM', COLORS.PM_COLOR);
      }
      this.sfx.itemPickup();
    } else {
      this.echoBonus += 2;
      this.floatText(pos, 'Protocol +2', COLORS.LOOT_ECHO);
      this.sfx.resonanceGain();
    }

    this.pickupFX(pos, this.dropColor(drop.kind));
    drop.beam.destroy();
    drop.glow.destroy();
    drop.icon.destroy();
    this.drops.delete(this.keyOf(gx, gy));
  }

  private isOccupied(gx: number, gy: number, ignore?: BaseCharacter): boolean {
    if (this.blocked[gx]?.[gy]) return true;
    if (this.player !== ignore && this.player.gx === gx && this.player.gy === gy) return true;
    return this.enemies.some(enemy =>
      enemy !== ignore &&
      enemy.isAlive() &&
      enemy.gx === gx &&
      enemy.gy === gy,
    );
  }

  private computeMoveCells(): void {
    this.moveCosts = bfsDistances(
      GRID.COLS,
      GRID.ROWS,
      (gx, gy) => this.isOccupied(gx, gy),
      this.player.gx,
      this.player.gy,
      this.player.pm,
    );

    this.reachableCells = new Set(this.moveCosts.keys());
    this.paintHighlights();
  }

  private computeSpellCells(spell: Spell): void {
    this.spellCells.clear();

    if (spell.effect.type === 'heal') {
      this.spellCells.add(this.keyOf(this.player.gx, this.player.gy));
      this.paintHighlights();
      return;
    }

    this.enemies.forEach(enemy => {
      if (!enemy.isAlive()) return;

      const distance = manhattan(this.player.gx, this.player.gy, enemy.gx, enemy.gy);
      if (distance >= spell.minRange && distance <= spell.maxRange) {
        this.spellCells.add(this.keyOf(enemy.gx, enemy.gy));
      }
    });

    this.paintHighlights();
  }

  private setTileTex(gx: number, gy: number, texture: string): void {
    this.tileSprites[gx]?.[gy]?.setTexture(texture);
  }

  private resetTileTextures(): void {
    for (let gx = 0; gx < GRID.COLS; gx++) {
      for (let gy = 0; gy < GRID.ROWS; gy++) {
        this.setTileTex(gx, gy, this.blocked[gx][gy] ? 'tile_blocked' : 'tile_normal');
      }
    }
  }

  private paintHighlights(): void {
    this.resetTileTextures();

    const cells = this.selectMode === 'move'
      ? this.reachableCells
      : this.selectMode === 'spell'
        ? this.spellCells
        : new Set<string>();
    const texture = this.selectMode === 'move' ? 'tile_move' : 'tile_spell';

    cells.forEach(key => {
      const [gx, gy] = key.split(',').map(Number);
      this.setTileTex(gx, gy, texture);
    });

    if (!this.hoveredCell) return;
    const key = this.keyOf(this.hoveredCell.gx, this.hoveredCell.gy);

    if (this.selectMode === 'move' && this.reachableCells.has(key)) {
      this.setTileTex(this.hoveredCell.gx, this.hoveredCell.gy, 'tile_hover');
    } else if (this.selectMode === 'spell' && this.spellCells.has(key)) {
      this.setTileTex(this.hoveredCell.gx, this.hoveredCell.gy, 'tile_echo');
    }
  }

  private clearHighlights(): void {
    this.reachableCells.clear();
    this.spellCells.clear();
    this.moveCosts.clear();
    this.hoveredCell = null;
    this.resetTileTextures();
  }

  private onGridClick(sx: number, sy: number): void {
    if (this.phase !== 'player' || sy > HUD_Y) return;

    const { gx, gy } = screenToGrid(sx, sy);
    if (gx < 0 || gx >= GRID.COLS || gy < 0 || gy >= GRID.ROWS) return;

    const key = this.keyOf(gx, gy);

    if (this.selectMode === 'move') {
      const cost = this.moveCosts.get(key);
      if (cost === undefined) return;

      this.player.pm -= cost;
      this.phase = 'animating';
      this.clearHighlights();
      this.sfx.shoot();

      this.player.moveTo(gx, gy, () => {
        this.phase = 'player';
        this.selectMode = 'move';
        this.collectCurrentTile();
        this.computeMoveCells();
        this.refreshHUD();
      });
      return;
    }

    if (this.selectMode === 'spell' && this.selectedSpell && this.spellCells.has(key)) {
      this.castPlayerSpell(this.selectedSpell, gx, gy);
    }
  }

  private onGridHover(sx: number, sy: number): void {
    if (this.selectMode === null) return;

    if (sy > HUD_Y) {
      if (this.hoveredCell) {
        this.hoveredCell = null;
        this.paintHighlights();
      }
      return;
    }

    const { gx, gy } = screenToGrid(sx, sy);
    const inside = gx >= 0 && gx < GRID.COLS && gy >= 0 && gy < GRID.ROWS;
    const nextHover = inside ? { gx, gy } : null;

    if (
      this.hoveredCell?.gx === nextHover?.gx &&
      this.hoveredCell?.gy === nextHover?.gy
    ) {
      return;
    }

    this.hoveredCell = nextHover;
    this.paintHighlights();
  }

  private castPlayerSpell(spell: Spell, tgx: number, tgy: number): void {
    const target = spell.effect.type === 'heal'
      ? this.player
      : this.enemyAt(tgx, tgy);

    if (!target) return;

    this.player.useSpell(spell);
    this.phase = 'animating';
    this.clearHighlights();
    this.selectedSpell = null;
    this.hud.setSpellSelected(null);
    this.refreshHUD();
    this.sfx.spellCast();

    const from = gridToScreen(this.player.gx, this.player.gy);
    const to = gridToScreen(tgx, tgy);
    const color = spell.effect.type === 'heal'
      ? COLORS.HEALTEXT
      : spell.effect.type === 'push'
        ? COLORS.ECHO_ALT
        : COLORS.DMGTEXT;

    this.spellFX(from, to, color, () => {
      const rolled = Phaser.Math.Between(spell.effect.minVal, spell.effect.maxVal);

      if (spell.effect.type === 'damage' && target instanceof EnemyCharacter) {
        this.floatText(gridToScreen(target.gx, target.gy), `-${rolled}`, COLORS.DMGTEXT);
        this.resolveEnemyDamage(target, rolled);
      } else if (spell.effect.type === 'heal') {
        this.player.heal(rolled);
        this.floatText(gridToScreen(this.player.gx, this.player.gy), `+${rolled}`, COLORS.HEALTEXT);
        this.sfx.heal();
      } else if (spell.effect.type === 'push' && target instanceof EnemyCharacter) {
        this.floatText(gridToScreen(target.gx, target.gy), `-${rolled}`, COLORS.ECHO_ALT);
        const died = this.resolveEnemyDamage(target, rolled);
        if (!died) this.pushCharacter(target, this.player.gx, this.player.gy, spell.effect.pushDist ?? 2);
      }

      this.spawnEcho(spell, tgx, tgy, rolled);

      if (this.checkWaveClear()) return;

      this.phase = 'player';
      this.selectMode = 'move';
      this.computeMoveCells();
      this.refreshHUD();
    });
  }

  private spawnEcho(spell: Spell, gx: number, gy: number, rolledValue: number): void {
    const key = this.keyOf(gx, gy);
    this.removeEcho(gx, gy);

    const pos = gridToScreen(gx, gy);
    const effect = spell.effect.type;
    const color = effect === 'heal'
      ? COLORS.HEALTEXT
      : effect === 'push'
        ? COLORS.ECHO_ALT
        : COLORS.ECHO;
    const basePower = Math.max(effect === 'heal' ? 8 : 4, Math.round(rolledValue * 0.55));
    const power = effect === 'heal'
      ? basePower + Math.ceil(this.echoBonus * 0.5)
      : basePower + this.echoBonus;

    const glow = this.add.image(pos.x, pos.y + 6, 'echo_glow')
      .setDepth((gx + gy) * 2 + 0.05)
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.34);
    const core = this.add.image(pos.x, pos.y, 'echo_core')
      .setDepth((gx + gy) * 2 + 0.08)
      .setTint(color)
      .setAlpha(0.95);

    this.tweens.add({
      targets: [glow, core],
      alpha: { from: 0.22, to: 0.8 },
      duration: 540,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.tweens.add({
      targets: core,
      scale: { from: 0.94, to: 1.08 },
      duration: 680,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.echoes.set(key, {
      gx,
      gy,
      effect,
      power,
      pushDist: Math.max(1, (spell.effect.pushDist ?? 1) - 1),
      glow,
      core,
    });
  }

  private removeEcho(gx: number, gy: number): void {
    const key = this.keyOf(gx, gy);
    const echo = this.echoes.get(key);
    if (!echo) return;

    echo.glow.destroy();
    echo.core.destroy();
    this.echoes.delete(key);
  }

  private clearEchoes(): void {
    [...this.echoes.values()].forEach(echo => {
      echo.glow.destroy();
      echo.core.destroy();
    });
    this.echoes.clear();
  }

  private resolveEchoes(onDone: () => void): void {
    const queue = [...this.echoes.values()];
    if (!queue.length) {
      onDone();
      return;
    }

    this.hud.showTurnBanner('Protocols executing', '#00ff88');

    let index = 0;
    const step = (): void => {
      if (index >= queue.length) {
        if (!this.checkWaveClear()) onDone();
        return;
      }

      const echo = queue[index++];
      const pos = gridToScreen(echo.gx, echo.gy);
      this.sfx.echoPulse();
      this.echoPulseFX(pos, this.colorForEffect(echo.effect));

      if (echo.effect === 'heal') {
        if (this.player.gx === echo.gx && this.player.gy === echo.gy) {
          this.player.heal(echo.power);
          this.floatText(pos, `+${echo.power}`, COLORS.HEALTEXT);
          this.sfx.heal();
        }
      } else {
        const enemy = this.enemyAt(echo.gx, echo.gy);
        if (enemy) {
          this.floatText(pos, `-${echo.power}`, this.colorForEffect(echo.effect));
          const died = this.resolveEnemyDamage(enemy, echo.power);
          if (echo.effect === 'push' && !died) {
            this.pushCharacter(enemy, this.player.gx, this.player.gy, echo.pushDist);
          }
        }
      }

      this.removeEcho(echo.gx, echo.gy);
      this.time.delayedCall(240, () => {
        if (this.checkWaveClear()) return;
        step();
      });
    };

    this.time.delayedCall(160, step);
  }

  private resolveEnemyDamage(target: EnemyCharacter, amount: number): boolean {
    const died = target.takeDamage(amount);
    if (died) {
      this.spawnDrop(target);
      this.totalScore += ENEMY_STATS[target.type]?.XP ?? 25;
      this.enemies = this.enemies.filter(enemy => enemy !== target);
      this.sfx.enemyDie();
    } else {
      this.sfx.enemyHit();
    }
    return died;
  }

  private canAttackPlayerFrom(gx: number, gy: number, spell: Spell): boolean {
    const distance = manhattan(gx, gy, this.player.gx, this.player.gy);
    return distance >= spell.minRange && distance <= spell.maxRange;
  }

  private chooseEnemyDestination(
    enemy: EnemyCharacter,
    spell: Spell,
  ): { gx: number; gy: number } | null {
    const distances = bfsDistances(
      GRID.COLS,
      GRID.ROWS,
      (gx, gy) => this.isOccupied(gx, gy, enemy),
      enemy.gx,
      enemy.gy,
      enemy.pm,
    );

    const candidates = [
      { gx: enemy.gx, gy: enemy.gy, cost: 0 },
      ...[...distances.entries()].map(([key, cost]) => {
        const [gx, gy] = key.split(',').map(Number);
        return { gx, gy, cost };
      }),
    ];

    const idealDistance = spell.minRange > 1
      ? Math.min(spell.maxRange, spell.minRange + 1)
      : 1;

    const scoreCell = (
      candidate: { gx: number; gy: number; cost: number },
      attackableOnly: boolean,
    ): number => {
      const distance = manhattan(candidate.gx, candidate.gy, this.player.gx, this.player.gy);
      const attackable = distance >= spell.minRange && distance <= spell.maxRange;
      if (attackableOnly && !attackable) return Number.NEGATIVE_INFINITY;

      let score = attackable ? 120 : 0;
      score -= Math.abs(distance - idealDistance) * 16;
      score -= candidate.cost * 5;

      if (enemy.type === 'range') score += distance * 3;
      if (enemy.type === 'tank') score -= distance * 4;
      if (enemy.type === 'basic') score -= distance * 2;
      if (distance < spell.minRange) score -= 28;
      return score;
    };

    const attackOptions = candidates
      .map(candidate => ({ candidate, score: scoreCell(candidate, true) }))
      .filter(entry => Number.isFinite(entry.score))
      .sort((a, b) => b.score - a.score || a.candidate.cost - b.candidate.cost);

    if (attackOptions.length > 0) {
      const best = attackOptions[0].candidate;
      if (best.gx === enemy.gx && best.gy === enemy.gy) return null;
      return { gx: best.gx, gy: best.gy };
    }

    const fallback = candidates
      .map(candidate => ({ candidate, score: scoreCell(candidate, false) }))
      .sort((a, b) => b.score - a.score || a.candidate.cost - b.candidate.cost)[0]?.candidate;

    if (!fallback || (fallback.gx === enemy.gx && fallback.gy === enemy.gy)) return null;
    return { gx: fallback.gx, gy: fallback.gy };
  }

  private enemyColor(enemy: EnemyCharacter): number {
    if (enemy.type === 'range') return COLORS.ENEMY_RANGE;
    if (enemy.type === 'tank') return COLORS.ENEMY_TANK;
    return COLORS.ENEMY_BASIC;
  }

  private pushCharacter(target: BaseCharacter, fromGx: number, fromGy: number, dist: number): void {
    const dx = Math.sign(target.gx - fromGx);
    const dy = Math.sign(target.gy - fromGy);
    let nx = target.gx;
    let ny = target.gy;

    for (let i = 0; i < dist; i++) {
      const cx = nx + dx;
      const cy = ny + dy;
      if (cx < 0 || cx >= GRID.COLS || cy < 0 || cy >= GRID.ROWS) break;
      if (this.isOccupied(cx, cy, target)) break;
      nx = cx;
      ny = cy;
    }

    if (nx !== target.gx || ny !== target.gy) {
      target.moveTo(nx, ny);
    }
  }

  private checkWaveClear(): boolean {
    if (this.enemies.some(enemy => enemy.isAlive())) return false;

    this.clearEchoes();

    if (this.wave >= WAVES.length - 1) {
      this.endGame(true);
      return true;
    }

    const nextWave = this.wave + 1;
    this.phase = 'animating';
    this.clearHighlights();
    this.player.setSelected(false);
    this.hud.setPlayerActive(false);
    this.hud.setSpellSelected(null);
    this.hud.showTurnBanner(`Deployment ${nextWave + 1}`, '#ffbb30');

    this.time.delayedCall(1200, () => {
      this.wave = nextWave;
      this.loadWave(this.wave);
      this.refreshHUD();
      this.beginPlayerTurn();
    });

    return true;
  }

  private startEnemyTurns(): void {
    if (this.checkWaveClear()) return;

    this.phase = 'animating';
    this.hud.showTurnBanner('Enemy cycle', '#ff4466');

    const alive = this.enemies.filter(enemy => enemy.isAlive());
    let index = 0;

    const next = (): void => {
      if (index >= alive.length) {
        this.beginPlayerTurn();
        return;
      }

      this.time.delayedCall(260, () => this.runEnemyTurn(alive[index++], next));
    };

    this.time.delayedCall(520, next);
  }

  private runEnemyTurn(enemy: EnemyCharacter, onDone: () => void): void {
    if (!enemy.isAlive()) {
      onDone();
      return;
    }

    enemy.startTurn();
    enemy.setSelected(true);
    const spell = enemy.spells[0];
    const attackColor = this.enemyColor(enemy);

    const finish = (): void => {
      enemy.setSelected(false);
      onDone();
    };

    const moveTarget = this.canAttackPlayerFrom(enemy.gx, enemy.gy, spell)
      ? null
      : this.chooseEnemyDestination(enemy, spell);

    const doMove = (remaining: number, cb: () => void): void => {
      if (remaining <= 0 || !moveTarget || (enemy.gx === moveTarget.gx && enemy.gy === moveTarget.gy)) {
        cb();
        return;
      }

      const step = bfsNextStep(
        GRID.COLS,
        GRID.ROWS,
        (gx, gy) => this.isOccupied(gx, gy, enemy),
        enemy.gx,
        enemy.gy,
        moveTarget.gx,
        moveTarget.gy,
      );

      if (!step) {
        cb();
        return;
      }

      enemy.pm--;
      enemy.moveTo(step.gx, step.gy, () => doMove(remaining - 1, cb));
    };

    const doAttack = (): void => {
      const distance = manhattan(enemy.gx, enemy.gy, this.player.gx, this.player.gy);

      if (enemy.pa >= spell.paCost && distance >= spell.minRange && distance <= spell.maxRange) {
        enemy.useSpell(spell);
        this.spellFX(
          gridToScreen(enemy.gx, enemy.gy),
          gridToScreen(this.player.gx, this.player.gy),
          attackColor,
          () => {
            const dmg = Phaser.Math.Between(spell.effect.minVal, spell.effect.maxVal);
            this.player.takeDamage(dmg);
            this.floatText(gridToScreen(this.player.gx, this.player.gy), `-${dmg}`, COLORS.HP_LOW);
            this.sfx.playerHit();
            this.cameras.main.shake(90, 0.008);

            if (!this.player.isAlive()) {
              enemy.setSelected(false);
              this.endGame(false);
              return;
            }

            finish();
          },
        );
      } else {
        finish();
      }
    };

    doMove(enemy.pm, doAttack);
  }

  private spellFX(
    from: { x: number; y: number },
    to: { x: number; y: number },
    color: number,
    onComplete: () => void,
  ): void {
    const projectile = this.add.circle(from.x, from.y, 6, color).setDepth(600);
    const halo = this.add.image(from.x, from.y, 'particle_soft')
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(599)
      .setScale(0.55)
      .setAlpha(0.65);

    this.tweens.add({
      targets: [projectile, halo],
      x: to.x,
      y: to.y,
      duration: 220,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        const spark = this.add.image(projectile.x, projectile.y, 'particle_soft')
          .setTint(color)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(0.28)
          .setScale(0.28)
          .setDepth(598);

        this.tweens.add({
          targets: spark,
          alpha: 0,
          scale: 0.8,
          duration: 140,
          onComplete: () => spark.destroy(),
        });
      },
      onComplete: () => {
        projectile.destroy();
        halo.destroy();
        this.spawnImpactRing(to, color);
        this.cameras.main.flash(60, ...this.colorToRgb(color));
        onComplete();
      },
    });
  }

  private echoPulseFX(pos: { x: number; y: number }, color: number): void {
    this.spawnImpactRing(pos, color, 0.7);
    this.cameras.main.shake(40, 0.003);
  }

  private spawnImpactRing(
    pos: { x: number; y: number },
    color: number,
    startScale = 0.45,
  ): void {
    const ring = this.add.image(pos.x, pos.y, 'fx_ring')
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(640)
      .setScale(startScale)
      .setAlpha(0.85);

    this.fxEmitter.setPosition(pos.x, pos.y).explode(8);

    this.tweens.add({
      targets: ring,
      scale: 1.45,
      alpha: 0,
      duration: 240,
      ease: 'Quad.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  private pickupFX(pos: { x: number; y: number }, color: number): void {
    const burst = this.add.image(pos.x, pos.y, 'fx_ring')
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(641)
      .setScale(0.34)
      .setAlpha(0.9);

    this.tweens.add({
      targets: burst,
      scale: 1.1,
      alpha: 0,
      duration: 220,
      ease: 'Quad.easeOut',
      onComplete: () => burst.destroy(),
    });
  }

  private floatText(pos: { x: number; y: number }, msg: string, color: number): void {
    const hex = `#${color.toString(16).padStart(6, '0')}`;
    const text = this.add.text(pos.x, pos.y - 10, msg, {
      fontSize: '18px',
      fontFamily: FONTS.TITLE,
      color: hex,
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(700);

    this.tweens.add({
      targets: text,
      y: text.y - 40,
      alpha: 0,
      duration: 820,
      ease: 'Power2',
      onComplete: () => text.destroy(),
    });
  }

  private colorForEffect(effect: Spell['effect']['type']): number {
    if (effect === 'heal') return COLORS.HEALTEXT;
    if (effect === 'push') return COLORS.ECHO_ALT;
    return COLORS.ECHO;
  }

  private colorToRgb(color: number): [number, number, number] {
    return [(color >> 16) & 0xff, (color >> 8) & 0xff, color & 0xff];
  }

  private endGame(win: boolean): void {
    if (this.phase === 'win' || this.phase === 'lose') return;

    this.phase = win ? 'win' : 'lose';
    this.clearHighlights();
    this.clearEchoes();
    this.clearDrops();
    this.player.setSelected(false);
    this.sfx.stopMusic();
    if (win) this.sfx.waveComplete();
    else this.sfx.gameOver();

    this.cameras.main.shake(220, 0.012);

    this.time.delayedCall(820, () => {
      this.scene.start('GameOverScene', {
        score: this.totalScore,
        wave: win ? WAVES.length : this.currentWaveNumber(),
        win,
      });
    });
  }
}
