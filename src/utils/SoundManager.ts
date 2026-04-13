import Phaser from 'phaser';

export default class SoundManager {
  private ctx: AudioContext | null = null;
  private musicInterval: ReturnType<typeof setInterval> | null = null;
  public muted = false;

  private getCtx(): AudioContext {
    if (!this.ctx) this.ctx = new AudioContext();
    return this.ctx;
  }

  attachUnlock(scene: Phaser.Scene): void {
    scene.input.once('pointerdown', () => this.unlock());
    scene.input.keyboard?.once('keydown', () => this.unlock());
  }

  unlock(): void {
    const ctx = this.getCtx();
    if (ctx.state === 'suspended') void ctx.resume();
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.18,
    delay = 0,
    freqEnd?: number,
  ): void {
    if (this.muted) return;

    const ctx = this.getCtx();
    if (ctx.state === 'suspended') return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = type;

    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, ctx.currentTime + delay + duration);
    }

    gain.gain.setValueAtTime(0.001, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + delay + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);

    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration);
  }

  private chord(notes: number[], duration: number, volume = 0.08, delay = 0): void {
    notes.forEach((note, index) => {
      this.tone(note, duration, index === 0 ? 'triangle' : 'sine', volume, delay + index * 0.012);
    });
  }

  shoot(): void {
    this.tone(680, 0.07, 'square', 0.09, 0, 290);
    this.tone(240, 0.09, 'triangle', 0.05, 0.01, 180);
  }

  enemyHit(): void {
    this.tone(210, 0.1, 'sawtooth', 0.11, 0, 160);
    this.tone(340, 0.06, 'square', 0.05, 0.02, 280);
  }

  enemyDie(): void {
    this.tone(300, 0.16, 'sawtooth', 0.18);
    this.tone(180, 0.2, 'triangle', 0.14, 0.05, 110);
  }

  spellCast(): void {
    this.chord([392, 523], 0.14, 0.1);
    this.tone(784, 0.18, 'sine', 0.08, 0.05, 932);
  }

  echoPulse(): void {
    this.tone(620, 0.14, 'triangle', 0.08);
    this.tone(930, 0.1, 'sine', 0.05, 0.03);
  }

  playerHit(): void {
    this.tone(110, 0.3, 'square', 0.22);
    this.tone(84, 0.25, 'sawtooth', 0.18, 0.05);
  }

  heal(): void {
    [330, 415, 523].forEach((f, i) => this.tone(f, 0.2, 'sine', 0.13, i * 0.06));
  }

  itemPickup(): void {
    this.tone(660, 0.08, 'triangle', 0.08);
    this.tone(880, 0.12, 'sine', 0.06, 0.03);
  }

  resonanceGain(): void {
    [392, 523, 784].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.08, i * 0.04));
  }

  waveComplete(): void {
    [330, 415, 523, 659].forEach((f, i) => this.tone(f, 0.32, 'triangle', 0.16, i * 0.08));
  }

  gameOver(): void {
    [440, 330, 220, 110].forEach((f, i) => this.tone(f, 0.38, 'sawtooth', 0.18, i * 0.14));
  }

  turnStart(): void {
    this.tone(520, 0.08, 'sine', 0.1);
    this.tone(780, 0.12, 'triangle', 0.08, 0.04);
  }

  startMusic(): void {
    if (this.musicInterval) return;

    const lead = [220, 247, 277, 330, 370, 330, 277, 247];
    const bass = [110, 110, 123, 123, 139, 139, 123, 123];
    const pads = [
      [220, 277, 330],
      [247, 311, 370],
      [220, 277, 330],
      [196, 247, 294],
    ];

    let step = 0;
    this.musicInterval = setInterval(() => {
      if (this.muted) return;

      const ctx = this.getCtx();
      if (ctx.state === 'suspended') return;

      const leadNote = lead[step % lead.length];
      const bassNote = bass[step % bass.length];
      const pad = pads[Math.floor(step / 2) % pads.length];

      this.tone(bassNote, 0.24, 'triangle', 0.05);
      this.tone(leadNote, 0.18, 'sine', 0.06, 0.02);
      if (step % 2 === 0) this.chord(pad, 0.36, 0.03, 0.02);

      step++;
    }, 240);
  }

  stopMusic(): void {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}
