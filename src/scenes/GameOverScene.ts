import Phaser from 'phaser';
import { WIDTH, HEIGHT, COLORS, FONTS } from '../config';

interface GameOverData {
  score: number;
  wave: number;
  win?: boolean;
}

export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
  }

  create(data: GameOverData): void {
    const score = data.score ?? 0;
    const wave = data.wave ?? 1;
    const win = Boolean(data.win);
    const accent = win ? COLORS.GOLD : COLORS.CORAL;
    const title = win ? 'VICTORY' : 'DEFEAT';
    const subtitle = win
      ? 'All hostile units neutralised. Protocols successful.'
      : 'Hull integrity lost. System can be rebooted.';

    this.drawBackdrop(accent, win);

    this.add.text(WIDTH / 2, 74, title, {
      fontSize: '68px',
      fontFamily: FONTS.TITLE,
      color: '#f9fbff',
      stroke: '#06111a',
      strokeThickness: 6,
    }).setOrigin(0.5);

    this.add.text(WIDTH / 2, 132, subtitle, {
      fontSize: '18px',
      fontFamily: FONTS.UI,
      color: `#${accent.toString(16).padStart(6, '0')}`,
    }).setOrigin(0.5);

    const mainPanel = this.panel(162, 182, 476, 208, COLORS.PANEL, 0.9, accent);
    mainPanel.setDepth(10);

    const portraitKey = win ? 'portrait_guardian' : 'portrait_colossus';
    const portrait = this.add.image(584, 314, portraitKey)
      .setScale(win ? 0.72 : 0.62)
      .setDepth(12)
      .setAlpha(win ? 0.92 : 0.7);
    if (!win) portrait.setTint(COLORS.ENEMY_TANK);

    this.tweens.add({
      targets: portrait,
      y: portrait.y - 10,
      duration: 2200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add.text(192, 214, 'Combat Log', {
      fontSize: '22px',
      fontFamily: FONTS.TITLE,
      color: '#ffffff',
    }).setDepth(12);

    const scoreCard = this.panel(192, 252, 200, 54, COLORS.PANEL_ALT, 0.96, COLORS.ECHO);
    scoreCard.setDepth(12);
    this.add.text(210, 266, 'Score', {
      fontSize: '13px',
      fontFamily: FONTS.UI,
      color: '#9fdcff',
    }).setDepth(13);
    this.add.text(210, 286, String(score), {
      fontSize: '28px',
      fontFamily: FONTS.TITLE,
      color: '#ffffff',
    }).setDepth(13);

    const waveCard = this.panel(414, 252, 194, 54, COLORS.PANEL_ALT, 0.96, accent);
    waveCard.setDepth(12);
    this.add.text(432, 266, 'Last deploy', {
      fontSize: '13px',
      fontFamily: FONTS.UI,
      color: `#${accent.toString(16).padStart(6, '0')}`,
    }).setDepth(13);
    this.add.text(432, 286, String(wave), {
      fontSize: '28px',
      fontFamily: FONTS.TITLE,
      color: '#ffffff',
    }).setDepth(13);

    const prev = this.readBestScore();
    const isRecord = score > prev;
    const best = isRecord ? score : prev;
    if (isRecord) this.writeBestScore(score);

    const recordCard = this.panel(192, 324, 416, 44, COLORS.PANEL_ALT, 0.9, COLORS.GOLD);
    recordCard.setDepth(12);
    this.add.text(400, 346, isRecord ? 'New record — optimal protocol efficiency' : `Best score: ${best}`, {
      fontSize: '16px',
      fontFamily: FONTS.UI,
      color: '#f9edc2',
    }).setOrigin(0.5).setDepth(13);

    const retry = this.makeButton(WIDTH / 2 - 112, 512, 184, 52, 'Reboot', COLORS.ECHO, () => {
      this.scene.start('GameScene');
    });
    const menu = this.makeButton(WIDTH / 2 + 112, 512, 184, 52, 'Main Menu', accent, () => {
      this.scene.start('MenuScene');
    });

    this.input.keyboard?.once('keydown-R', () => retry.emit('pointerdown'));
    this.input.keyboard?.once('keydown-M', () => menu.emit('pointerdown'));
  }

  private drawBackdrop(accent: number, win: boolean): void {
    this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, COLORS.BG);

    const veil = this.add.graphics();
    veil.fillGradientStyle(0x06111a, 0x08121b, 0x13253a, 0x0a1622, 1);
    veil.fillRect(0, 0, WIDTH, HEIGHT);

    this.add.image(620, 156, 'menu_sigil')
      .setScale(0.78)
      .setAlpha(0.3)
      .setTint(win ? COLORS.GOLD : COLORS.ECHO_ALT)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.add.ellipse(612, 410, 290, 86, 0x000000, 0.3);
    this.add.ellipse(620, 136, 184, 184, accent, 0.05);

    for (let i = 0; i < 24; i++) {
      const x = Phaser.Math.Between(30, WIDTH - 30);
      const y = Phaser.Math.Between(20, HEIGHT - 20);
      const r = Phaser.Math.FloatBetween(1.5, 4.5);
      this.add.circle(x, y, r, i % 4 === 0 ? accent : COLORS.ECHO, 0.16);
    }
  }

  private panel(
    x: number,
    y: number,
    width: number,
    height: number,
    fill: number,
    alpha: number,
    edge: number,
  ): Phaser.GameObjects.Rectangle {
    const rect = this.add.rectangle(x + width / 2, y + height / 2, width, height, fill, alpha)
      .setOrigin(0.5)
      .setStrokeStyle(2, edge, 0.52);
    this.add.rectangle(x + width / 2, y + 8, width - 18, 10, 0xffffff, 0.035).setOrigin(0.5);
    return rect;
  }

  private makeButton(
    x: number,
    y: number,
    width: number,
    height: number,
    label: string,
    edge: number,
    onClick: () => void,
  ): Phaser.GameObjects.Rectangle {
    const button = this.panel(x - width / 2, y - height / 2, width, height, COLORS.PANEL_ALT, 0.96, edge)
      .setInteractive({ useHandCursor: true })
      .setDepth(20);

    const text = this.add.text(x, y - 2, label, {
      fontSize: '24px',
      fontFamily: FONTS.TITLE,
      color: '#f8fbff',
    }).setOrigin(0.5).setDepth(21);

    button.on('pointerover', () => {
      button.setScale(1.02);
      text.setTint(edge);
    });
    button.on('pointerout', () => {
      button.setScale(1);
      text.clearTint();
    });
    button.on('pointerdown', onClick);
    return button;
  }

  private readBestScore(): number {
    try {
      return parseInt(localStorage.getItem('echo_highscore') ?? '0', 10);
    } catch {
      return 0;
    }
  }

  private writeBestScore(score: number): void {
    try {
      localStorage.setItem('echo_highscore', String(score));
    } catch {
      // Ignore storage failures in restricted environments.
    }
  }
}
