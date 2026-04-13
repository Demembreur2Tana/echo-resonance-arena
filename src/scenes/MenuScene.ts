import Phaser from 'phaser';
import { WIDTH, HEIGHT, COLORS, FONTS } from '../config';

export default class MenuScene extends Phaser.Scene {
  private started = false;

  constructor() {
    super({ key: 'MenuScene' });
  }

  create(): void {
    this.started = false;
    this.drawBackdrop();
    this.buildShowcase();
    this.buildCopy();
    this.buildStartButton();

    this.input.keyboard?.once('keydown-ENTER', () => this.startGame());
    this.input.keyboard?.once('keydown-SPACE', () => this.startGame());
  }

  private startGame(): void {
    if (this.started) return;
    this.started = true;
    this.cameras.main.flash(170, 140, 225, 255);
    this.time.delayedCall(110, () => this.scene.start('GameScene'));
  }

  private drawBackdrop(): void {
    this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, COLORS.BG);

    const gradient = this.add.graphics();
    gradient.fillGradientStyle(0x051019, 0x08121b, 0x13304a, 0x0a1825, 1);
    gradient.fillRect(0, 0, WIDTH, HEIGHT);

    const veil = this.add.graphics();
    veil.fillStyle(COLORS.ECHO, 0.05);
    veil.fillTriangle(424, 0, 540, 0, 800, 600);
    veil.fillStyle(COLORS.GOLD, 0.03);
    veil.fillTriangle(558, 0, 646, 0, 800, 600);

    this.add.image(604, 156, 'menu_sigil')
      .setScale(1.02)
      .setAlpha(0.28)
      .setTint(COLORS.ECHO)
      .setBlendMode(Phaser.BlendModes.ADD);

    const halo = this.add.circle(622, 138, 112, COLORS.GOLD, 0.05)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({
      targets: halo,
      alpha: { from: 0.03, to: 0.09 },
      scale: { from: 0.96, to: 1.04 },
      duration: 2800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add.ellipse(620, HEIGHT - 68, 420, 86, 0x000000, 0.3);
    this.add.ellipse(620, HEIGHT - 62, 340, 60, COLORS.ECHO, 0.05);

    for (let index = 0; index < 6; index++) {
      const shard = this.add.image(
        502 + index * 42 + Phaser.Math.Between(-8, 10),
        58 + index * 38,
        'menu_shard',
      )
        .setAlpha(0.18 + index * 0.03)
        .setTint(index % 2 === 0 ? COLORS.ECHO : COLORS.GOLD)
        .setRotation(Phaser.Math.FloatBetween(-0.18, 0.2))
        .setScale(0.72 + index * 0.06);

      this.tweens.add({
        targets: shard,
        y: shard.y - 12,
        rotation: shard.rotation + 0.15,
        duration: 1800 + index * 120,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    this.add.particles(0, 0, 'particle_soft', {
      x: { min: 20, max: WIDTH - 20 },
      y: { min: 20, max: HEIGHT - 20 },
      frequency: 220,
      lifespan: 2400,
      speedY: { min: -18, max: -36 },
      speedX: { min: -8, max: 8 },
      scale: { start: 0.16, end: 0.5 },
      alpha: { start: 0.12, end: 0 },
      tint: [COLORS.ECHO, COLORS.GOLD, COLORS.WHITE],
      blendMode: Phaser.BlendModes.ADD,
    });
  }

  private buildShowcase(): void {
    const glow = this.add.circle(608, 288, 148, COLORS.ECHO, 0.08)
      .setBlendMode(Phaser.BlendModes.ADD);
    const gold = this.add.circle(596, 306, 124, COLORS.GOLD, 0.04)
      .setBlendMode(Phaser.BlendModes.ADD);

    const guardian = this.add.image(614, 370, 'portrait_guardian').setScale(0.9).setDepth(20);
    const raider = this.add.image(520, 376, 'portrait_raider')
      .setScale(0.62)
      .setAlpha(0.32)
      .setTint(COLORS.ENEMY_BASIC)
      .setDepth(14);
    const seer = this.add.image(718, 364, 'portrait_seer')
      .setScale(0.6)
      .setAlpha(0.28)
      .setTint(COLORS.ENEMY_RANGE)
      .setDepth(14);

    [guardian, raider, seer].forEach((portrait, index) => {
      this.tweens.add({
        targets: portrait,
        y: portrait.y - 10,
        duration: 2200 + index * 140,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });

    this.tweens.add({
      targets: [glow, gold],
      alpha: { from: 0.04, to: 0.11 },
      scale: { from: 0.96, to: 1.03 },
      duration: 2600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private buildCopy(): void {
    const left = 62;
    const best = this.readBestScore();

    this.add.text(left, 74, 'ECHO', {
      fontSize: '94px',
      fontFamily: FONTS.TITLE,
      color: '#f7fbff',
      stroke: '#051019',
      strokeThickness: 6,
    });

    this.add.text(left + 6, 154, 'Resonance Arena', {
      fontSize: '30px',
      fontFamily: FONTS.TITLE,
      color: '#ffd98b',
      fontStyle: 'italic',
    });

    this.add.text(left, 220, 'A luminous tactical ritual where every spell leaves an Echo that returns on your next turn.', {
      fontSize: '20px',
      fontFamily: FONTS.UI,
      color: '#c7dfef',
      wordWrap: { width: 310 },
      lineSpacing: 6,
    });

    this.add.text(left, 320, 'Cast. Reposition. Survive the aftershock.', {
      fontSize: '17px',
      fontFamily: FONTS.UI,
      color: '#92c7e3',
    });

    this.add.text(left, 356, 'Best score', {
      fontSize: '12px',
      fontFamily: FONTS.UI,
      color: '#9cc3d9',
      letterSpacing: 2,
    });

    this.add.text(left, 374, best, {
      fontSize: '28px',
      fontFamily: FONTS.TITLE,
      color: '#ffffff',
    });

    this.add.text(left, 432, 'Click to move. Keys 1-4 to cast. Enter to end turn.', {
      fontSize: '13px',
      fontFamily: FONTS.UI,
      color: '#88aec6',
    });
  }

  private buildStartButton(): void {
    const x = 206;
    const y = 522;

    const glow = this.add.circle(x, y, 116, COLORS.ECHO, 0.08)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(10);

    const button = this.add.rectangle(x, y, 268, 58, COLORS.PANEL_ALT, 0.96)
      .setStrokeStyle(2, COLORS.GOLD, 0.58)
      .setInteractive({ useHandCursor: true })
      .setDepth(20);

    this.add.rectangle(x, y - 18, 216, 10, 0xffffff, 0.04).setDepth(21);

    const label = this.add.text(x, y - 4, 'ENTER THE ARENA', {
      fontSize: '28px',
      fontFamily: FONTS.TITLE,
      color: '#f9fbff',
      stroke: '#08121b',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(22);

    const hint = this.add.text(x, y + 16, 'Press Enter or click to begin', {
      fontSize: '12px',
      fontFamily: FONTS.UI,
      color: '#9dc3d9',
    }).setOrigin(0.5).setDepth(22);

    button.on('pointerover', () => {
      button.setScale(1.02);
      label.setTint(COLORS.GOLD);
      hint.setColor('#d7ecff');
    });
    button.on('pointerout', () => {
      button.setScale(1);
      label.clearTint();
      hint.setColor('#9dc3d9');
    });
    button.on('pointerdown', () => this.startGame());

    this.tweens.add({
      targets: [button, glow],
      scaleX: 1.02,
      scaleY: 1.02,
      alpha: { from: 0.94, to: 1 },
      duration: 960,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private readBestScore(): string {
    try {
      return localStorage.getItem('echo_highscore') ?? '0';
    } catch {
      return '0';
    }
  }
}
