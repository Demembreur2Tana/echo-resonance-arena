import Phaser from 'phaser';
import { WIDTH, HUD_Y, HUD_H, COLORS, FONTS } from '../config';
import { PlayerCharacter } from '../objects/Character';
import { Spell } from '../objects/Spell';

const LEFT_PANEL_W = 174;
const RIGHT_PANEL_W = 150;
const CARD_W = 102;
const CARD_H = 108;
const CARD_GAP = 8;
const HUD_CY = HUD_Y + HUD_H / 2;

const spellCenters = (): number[] => {
  const totalWidth = 4 * CARD_W + 3 * CARD_GAP;
  const startX = LEFT_PANEL_W + ((WIDTH - LEFT_PANEL_W - RIGHT_PANEL_W) - totalWidth) / 2 + CARD_W / 2;
  return [0, 1, 2, 3].map(index => startX + index * (CARD_W + CARD_GAP));
};

export default class GameHUD {
  private scene: Phaser.Scene;
  private player: PlayerCharacter;
  private onSpellClick: (index: number) => void;
  private onEndTurn: () => void;

  private hpBarBg!: Phaser.GameObjects.Graphics;
  private hpBarFg!: Phaser.GameObjects.Graphics;
  private hpText!: Phaser.GameObjects.Text;
  private paDots!: Phaser.GameObjects.Graphics;
  private pmDots!: Phaser.GameObjects.Graphics;
  private statsInfo!: Phaser.GameObjects.Text;

  private detailTitle!: Phaser.GameObjects.Text;
  private detailBody!: Phaser.GameObjects.Text;
  private endBg!: ReturnType<Phaser.Scene['rexUI']['add']['roundRectangle']>;
  private endText!: Phaser.GameObjects.Text;

  private spellData: Array<{
    bg: ReturnType<Phaser.Scene['rexUI']['add']['roundRectangle']>;
    border: ReturnType<Phaser.Scene['rexUI']['add']['roundRectangle']>;
    icon: Phaser.GameObjects.Image;
    cdOverlay: ReturnType<Phaser.Scene['rexUI']['add']['roundRectangle']>;
    cdText: Phaser.GameObjects.Text;
    paText: Phaser.GameObjects.Text;
    nameText: Phaser.GameObjects.Text;
    descText: Phaser.GameObjects.Text;
    spell: Spell;
  }> = [];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private toast!: any;
  private selectedIdx: number | null = null;
  private playerActive = true;

  constructor(
    scene: Phaser.Scene,
    player: PlayerCharacter,
    onSpellClick: (index: number) => void,
    onEndTurn: () => void,
  ) {
    this.scene = scene;
    this.player = player;
    this.onSpellClick = onSpellClick;
    this.onEndTurn = onEndTurn;

    this.buildFrame();
    this.buildStatsPanel();
    this.buildSpellCards();
    this.buildRightPanel();
    this.buildToast();
    this.refresh();
  }

  refresh(waveNum?: number, score?: number, lootSummary?: string): void {
    this.refreshHp();
    this.refreshDots();
    this.refreshSpellCards();
    this.refreshDetails();

    if (waveNum !== undefined && score !== undefined) {
      const lootLine = lootSummary ? `\n${lootSummary}` : '';
      this.statsInfo.setText(`Wave ${waveNum}\nScore ${score}${lootLine}`);
    }
  }

  setSpellSelected(index: number | null): void {
    this.selectedIdx = index;
    this.refreshSpellCards();
    this.refreshDetails();
  }

  setPlayerActive(active: boolean): void {
    this.playerActive = active;
    const alpha = active ? 1 : 0.52;

    this.endBg.setAlpha(alpha);
    this.endText.setAlpha(alpha);
    this.detailTitle.setAlpha(alpha);
    this.detailBody.setAlpha(alpha);

    this.spellData.forEach(entry => {
      if (!entry.cdOverlay.visible) entry.bg.setAlpha(alpha);
      entry.border.setAlpha(alpha);
      entry.icon.setAlpha(alpha);
      entry.nameText.setAlpha(alpha);
      entry.descText.setAlpha(alpha);
    });
  }

  showTurnBanner(message: string, color: string): void {
    const text = this.toast.getElement('text') as Phaser.GameObjects.Text;
    text.setColor(color);
    this.toast.showMessage(message);
  }

  private buildFrame(): void {
    const depth = 100;
    const rexUI = this.scene.rexUI;

    const root = rexUI.add.roundRectangle(WIDTH / 2, HUD_CY, WIDTH - 16, HUD_H - 12, 18, COLORS.PANEL, 0.95)
      .setDepth(depth);
    (root as Phaser.GameObjects.Shape).setStrokeStyle(2, COLORS.PANEL_EDGE, 0.55);

    rexUI.add.roundRectangle(WIDTH / 2, HUD_Y + 14, WIDTH - 44, 16, 8, 0xffffff, 0.03).setDepth(depth + 1);
    this.scene.add.image(WIDTH / 2, HUD_Y + 82, 'menu_sigil')
      .setScale(0.23)
      .setAlpha(0.08)
      .setTint(COLORS.ECHO)
      .setDepth(depth);

    const topLine = this.scene.add.graphics().setDepth(depth + 2);
    topLine.lineStyle(1, COLORS.PANEL_EDGE, 0.55);
    topLine.lineBetween(14, HUD_Y, WIDTH - 14, HUD_Y);
  }

  private buildStatsPanel(): void {
    const depth = 110;
    const left = 24;
    const top = HUD_Y + 18;

    this.scene.add.text(left, top, 'Guardian', {
      fontSize: '26px',
      fontFamily: FONTS.TITLE,
      color: '#f8fbff',
    }).setDepth(depth);

    this.scene.add.text(left, top + 24, 'Vitality / Action / Movement', {
      fontSize: '11px',
      fontFamily: FONTS.UI,
      color: '#8eb6cc',
    }).setDepth(depth);

    this.hpBarBg = this.scene.add.graphics().setDepth(depth);
    this.hpBarBg.fillStyle(COLORS.HP_BG, 1).fillRoundedRect(left, top + 50, LEFT_PANEL_W - 38, 12, 5);
    this.hpBarFg = this.scene.add.graphics().setDepth(depth + 1);

    this.hpText = this.scene.add.text(left + (LEFT_PANEL_W - 38) / 2, top + 56, '', {
      fontSize: '10px',
      fontFamily: FONTS.UI,
      color: '#ffffff',
    }).setOrigin(0.5).setDepth(depth + 2);

    this.scene.add.text(left, top + 78, 'PA', {
      fontSize: '12px',
      fontFamily: FONTS.UI,
      color: '#ffe39a',
    }).setDepth(depth);
    this.paDots = this.scene.add.graphics().setDepth(depth + 1);

    this.scene.add.text(left, top + 108, 'PM', {
      fontSize: '12px',
      fontFamily: FONTS.UI,
      color: '#9edbff',
    }).setDepth(depth);
    this.pmDots = this.scene.add.graphics().setDepth(depth + 1);

    this.statsInfo = this.scene.add.text(left, top + 118, '', {
      fontSize: '11px',
      fontFamily: FONTS.UI,
      color: '#9bbfd3',
      lineSpacing: 2,
    }).setDepth(depth);
  }

  private buildSpellCards(): void {
    const depth = 110;
    const rexUI = this.scene.rexUI;
    const centers = spellCenters();

    this.player.spells.forEach((spell, index) => {
      const x = centers[index];
      const y = HUD_Y + 88;

      const bg = rexUI.add.roundRectangle(x, y, CARD_W, CARD_H, 14, COLORS.PANEL_ALT, 1)
        .setDepth(depth)
        .setInteractive({ useHandCursor: true });
      const border = rexUI.add.roundRectangle(x, y, CARD_W, CARD_H, 14)
        .setDepth(depth + 1);
      (border as Phaser.GameObjects.Shape).setStrokeStyle(1.5, COLORS.PANEL_EDGE, 1);
      (border as Phaser.GameObjects.Shape).isFilled = false;

      const icon = this.scene.add.image(x, y - 24, spell.iconKey)
        .setDisplaySize(42, 42)
        .setDepth(depth + 2);

      rexUI.add.roundRectangle(x - CARD_W / 2 + 20, y - CARD_H / 2 + 14, 36, 18, 5, 0x24190d, 0.92)
        .setDepth(depth + 2);
      const paText = this.scene.add.text(x - CARD_W / 2 + 20, y - CARD_H / 2 + 14, `${spell.paCost} PA`, {
        fontSize: '10px',
        fontFamily: FONTS.UI,
        color: '#ffe39a',
      }).setOrigin(0.5).setDepth(depth + 3);

      rexUI.add.roundRectangle(x + CARD_W / 2 - 12, y - CARD_H / 2 + 14, 18, 18, 4, 0x132332, 0.96)
        .setDepth(depth + 2);
      this.scene.add.text(x + CARD_W / 2 - 12, y - CARD_H / 2 + 14, `${index + 1}`, {
        fontSize: '10px',
        fontFamily: FONTS.MONO,
        color: '#9dc6dd',
      }).setOrigin(0.5).setDepth(depth + 3);

      const nameText = this.scene.add.text(x, y + 14, spell.name, {
        fontSize: '16px',
        fontFamily: FONTS.TITLE,
        color: '#f6fbff',
      }).setOrigin(0.5).setDepth(depth + 2);

      const descText = this.scene.add.text(x, y + 34, spell.desc.split('|').map(part => part.trim())[0] ?? '', {
        fontSize: '10px',
        fontFamily: FONTS.UI,
        color: '#90b7cd',
      }).setOrigin(0.5).setDepth(depth + 2);

      const cdOverlay = rexUI.add.roundRectangle(x, y, CARD_W, CARD_H, 14, 0x020509, 0.76)
        .setDepth(depth + 4);
      const cdText = this.scene.add.text(x, y, '', {
        fontSize: '30px',
        fontFamily: FONTS.TITLE,
        color: '#ff7d68',
        stroke: '#000000',
        strokeThickness: 4,
      }).setOrigin(0.5).setDepth(depth + 5);
      cdOverlay.setVisible(false);
      cdText.setVisible(false);

      (bg as Phaser.GameObjects.Shape).on('pointerover', () => {
        if (!cdOverlay.visible) {
          bg.y = y - 2;
          border.y = y - 2;
          icon.y = y - 26;
        }
      });
      (bg as Phaser.GameObjects.Shape).on('pointerout', () => {
        if (this.selectedIdx !== index) {
          bg.y = y;
          border.y = y;
          icon.y = y - 24;
        }
      });
      (bg as Phaser.GameObjects.Shape).on('pointerdown', () => {
        if (this.playerActive) this.onSpellClick(index);
      });

      this.spellData.push({
        bg: bg as ReturnType<Phaser.Scene['rexUI']['add']['roundRectangle']>,
        border,
        icon,
        cdOverlay,
        cdText,
        paText,
        nameText,
        descText,
        spell,
      });
    });
  }

  private buildRightPanel(): void {
    const depth = 110;
    const centerX = WIDTH - RIGHT_PANEL_W / 2;

    this.detailTitle = this.scene.add.text(centerX, HUD_Y + 26, 'Spell Focus', {
      fontSize: '22px',
      fontFamily: FONTS.TITLE,
      color: '#ffffff',
    }).setOrigin(0.5, 0).setDepth(depth);

    this.detailBody = this.scene.add.text(centerX, HUD_Y + 56, '', {
      fontSize: '12px',
      fontFamily: FONTS.UI,
      color: '#a9cade',
      align: 'center',
      wordWrap: { width: RIGHT_PANEL_W - 34 },
      lineSpacing: 6,
    }).setOrigin(0.5, 0).setDepth(depth + 1);

    const rexUI = this.scene.rexUI;
    this.endBg = rexUI.add.roundRectangle(centerX, HUD_Y + 144, RIGHT_PANEL_W - 24, 44, 12, COLORS.PANEL_ALT, 1)
      .setDepth(depth)
      .setInteractive({ useHandCursor: true });
    (this.endBg as Phaser.GameObjects.Shape).setStrokeStyle(2, COLORS.GOLD, 0.5);

    this.endText = this.scene.add.text(centerX, HUD_Y + 140, 'End Turn', {
      fontSize: '22px',
      fontFamily: FONTS.TITLE,
      color: '#f7fbff',
    }).setOrigin(0.5).setDepth(depth + 1);

    this.scene.add.text(centerX, HUD_Y + 160, 'Enter', {
      fontSize: '11px',
      fontFamily: FONTS.MONO,
      color: '#92b9d0',
    }).setOrigin(0.5).setDepth(depth + 1);

    (this.endBg as Phaser.GameObjects.Shape).on('pointerover', () => {
      if (this.playerActive) (this.endBg as Phaser.GameObjects.Shape).setFillStyle(0x1e384b, 1);
    });
    (this.endBg as Phaser.GameObjects.Shape).on('pointerout', () => {
      (this.endBg as Phaser.GameObjects.Shape).setFillStyle(COLORS.PANEL_ALT, 1);
    });
    (this.endBg as Phaser.GameObjects.Shape).on('pointerdown', () => {
      if (this.playerActive) this.onEndTurn();
    });
  }

  private buildToast(): void {
    const rexUI = this.scene.rexUI;
    this.toast = rexUI.add.toast({
      x: WIDTH / 2,
      y: HUD_Y / 2 - 20,
      background: rexUI.add.roundRectangle(0, 0, 2, 2, 18, COLORS.PANEL, 0.94),
      text: this.scene.add.text(0, 0, '', {
        fontSize: '34px',
        fontFamily: FONTS.TITLE,
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 4,
      }),
      space: { left: 30, right: 30, top: 14, bottom: 14 },
      duration: { in: 250, hold: 820, out: 300 },
    }).setDepth(800);
  }

  private refreshHp(): void {
    const ratio = this.player.hp / this.player.maxHp;
    const color = ratio > 0.4 ? COLORS.HP_FG : COLORS.HP_LOW;
    const width = LEFT_PANEL_W - 38;

    this.hpBarFg.clear();
    this.hpBarFg.fillStyle(color, 1).fillRoundedRect(24, HUD_Y + 68, width * ratio, 12, 5);
    this.hpText.setText(`${this.player.hp} / ${this.player.maxHp}`);
  }

  private refreshDots(): void {
    const left = 36;
    const gap = 16;
    const radius = 6;

    this.paDots.clear();
    for (let index = 0; index < this.player.maxPa; index++) {
      const filled = index < this.player.pa;
      this.paDots.fillStyle(filled ? COLORS.PA_COLOR : 0x2d3239, 1);
      this.paDots.fillCircle(left + index * gap, HUD_Y + 100, radius);
      this.paDots.lineStyle(1, filled ? 0xfff0bd : 0x3b4652, 0.8);
      this.paDots.strokeCircle(left + index * gap, HUD_Y + 100, radius);
    }

    this.pmDots.clear();
    for (let index = 0; index < this.player.maxPm; index++) {
      const filled = index < this.player.pm;
      this.pmDots.fillStyle(filled ? COLORS.PM_COLOR : 0x2d3239, 1);
      this.pmDots.fillCircle(left + index * gap, HUD_Y + 130, radius);
      this.pmDots.lineStyle(1, filled ? 0xc7eaff : 0x3b4652, 0.8);
      this.pmDots.strokeCircle(left + index * gap, HUD_Y + 130, radius);
    }
  }

  private refreshSpellCards(): void {
    this.spellData.forEach((entry, index) => {
      const cooldown = this.player.cooldowns.get(entry.spell.id) ?? 0;
      const onCooldown = cooldown > 0;
      const lacksPa = this.player.pa < entry.spell.paCost;
      const selected = index === this.selectedIdx;
      const baseY = HUD_Y + 88;

      entry.cdOverlay.setVisible(onCooldown);
      entry.cdText.setVisible(onCooldown);
      if (onCooldown) entry.cdText.setText(String(cooldown));

      entry.paText.setText(onCooldown ? `CD ${cooldown}` : `${entry.spell.paCost} PA`);
      entry.paText.setColor(onCooldown ? '#ff7d68' : lacksPa ? '#7b6653' : '#ffe39a');

      const activeAlpha = onCooldown ? 1 : lacksPa ? 0.42 : this.playerActive ? 1 : 0.52;
      entry.bg.setAlpha(activeAlpha);
      entry.border.setAlpha(this.playerActive ? 1 : 0.52);

      (entry.bg as Phaser.GameObjects.Shape).setFillStyle(selected ? 0x23485f : COLORS.PANEL_ALT, 1);
      (entry.border as Phaser.GameObjects.Shape).setStrokeStyle(
        selected ? 2 : 1.5,
        selected ? COLORS.GOLD : lacksPa ? 0x365263 : COLORS.PANEL_EDGE,
        1,
      );

      const lifted = selected ? -4 : 0;
      entry.bg.y = baseY + lifted;
      entry.border.y = baseY + lifted;
      entry.icon.y = baseY - 24 + lifted;
    });
  }

  private refreshDetails(): void {
    if (this.selectedIdx === null) {
      this.detailTitle.setText('Spell Focus');
      this.detailBody.setText('Select a spell to inspect it.\nEvery cast leaves an Echo for next turn.\nEsc cancels targeting.');
      return;
    }

    const spell = this.player.spells[this.selectedIdx];
    const details = spell.desc.split('|').map(part => part.trim()).join('\n');
    const cooldown = spell.cooldown > 0 ? `Cooldown ${spell.cooldown}` : 'Ready every turn';

    this.detailTitle.setText(spell.name);
    this.detailBody.setText(`${details}\n${cooldown}`);
  }
}
