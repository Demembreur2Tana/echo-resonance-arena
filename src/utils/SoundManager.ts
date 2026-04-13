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

  /** Short burst of filtered noise — mechanical percussion / impact crunch */
  private noiseBurst(volume: number, delay = 0, filterFreq = 900): void {
    if (this.muted) return;
    const ctx = this.getCtx();
    if (ctx.state === 'suspended') return;

    const dur = 0.06;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    const filt = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    src.buffer = buf;
    filt.type = 'bandpass';
    filt.frequency.value = filterFreq;
    filt.Q.value = 0.8;

    src.connect(filt);
    filt.connect(gain);
    gain.connect(ctx.destination);

    gain.gain.setValueAtTime(volume, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + dur);

    src.start(ctx.currentTime + delay);
    src.stop(ctx.currentTime + delay + dur);
  }

  // ─── SFX ────────────────────────────────────────────────────────────────────

  /** Unit movement — servo whir */
  shoot(): void {
    this.tone(340, 0.05, 'square', 0.09, 0, 180);
    this.tone(720, 0.07, 'sawtooth', 0.05, 0.02, 260);
    this.noiseBurst(0.04, 0.01, 600);
  }

  /** Enemy impact hit */
  enemyHit(): void {
    this.tone(280, 0.06, 'sawtooth', 0.12, 0, 180);
    this.noiseBurst(0.07, 0, 1200);
  }

  /** Enemy unit destroyed — power-down sequence */
  enemyDie(): void {
    this.noiseBurst(0.14, 0, 800);
    this.tone(280, 0.1, 'sawtooth', 0.16, 0.02, 80);
    this.tone(110, 0.28, 'square', 0.12, 0.08, 40);
  }

  /** Protocol execution — capacitor charge + electrical discharge */
  spellCast(): void {
    this.tone(520, 0.09, 'sawtooth', 0.07, 0, 1600);
    this.tone(1400, 0.05, 'square', 0.1, 0.07, 320);
    this.noiseBurst(0.06, 0.06, 1800);
  }

  /** Stored protocol pulse — circuit activation buzz */
  echoPulse(): void {
    this.tone(660, 0.08, 'square', 0.09, 0, 1100);
    this.tone(440, 0.06, 'triangle', 0.05, 0.04, 660);
    this.noiseBurst(0.03, 0.02, 1400);
  }

  /** Player hull damage — impact + alarm */
  playerHit(): void {
    this.noiseBurst(0.18, 0, 500);
    this.tone(90, 0.32, 'square', 0.22, 0, 80);
    this.tone(440, 0.14, 'sawtooth', 0.1, 0.06);
    this.tone(440, 0.14, 'sawtooth', 0.08, 0.24);
  }

  /** Self-Repair — ascending repair beeps */
  heal(): void {
    [880, 1100, 1320, 1540].forEach((f, i) =>
      this.tone(f, 0.11, 'sine', 0.09, i * 0.065),
    );
    this.tone(440, 0.16, 'triangle', 0.05, 0.02);
  }

  /** Item pickup — data chime */
  itemPickup(): void {
    this.tone(880, 0.07, 'triangle', 0.09);
    this.tone(1320, 0.1, 'sine', 0.07, 0.04);
  }

  /** Circuit chip collected — resonance gain */
  resonanceGain(): void {
    [440, 660, 880, 1320].forEach((f, i) =>
      this.tone(f, 0.16, 'sine', 0.07, i * 0.04),
    );
    this.noiseBurst(0.03, 0.02, 2200);
  }

  /** Wave cleared — tactical victory jingle */
  waveComplete(): void {
    [330, 440, 660, 880].forEach((f, i) =>
      this.tone(f, 0.22, 'sine', 0.13, i * 0.08),
    );
    this.noiseBurst(0.06, 0, 600);
  }

  /** Game over — system failure cascade */
  gameOver(): void {
    this.tone(440, 0.08, 'sawtooth', 0.2, 0);
    this.tone(330, 0.1, 'sawtooth', 0.18, 0.12);
    this.tone(220, 0.16, 'square', 0.15, 0.26);
    this.tone(110, 0.3, 'sawtooth', 0.2, 0.42);
    this.noiseBurst(0.12, 0.1, 400);
    this.noiseBurst(0.08, 0.35, 300);
  }

  /** New cycle begins — initialisation beep */
  turnStart(): void {
    this.tone(880, 0.05, 'square', 0.1);
    this.tone(1100, 0.05, 'square', 0.08, 0.06);
    this.tone(660, 0.09, 'triangle', 0.07, 0.1);
  }

  // ─── Music ──────────────────────────────────────────────────────────────────

  /**
   * Industrial electronic loop.
   * Square-wave bass + staccato lead + mechanical noise percussion.
   * Tempo: 200 ms / step (~150 BPM feel).
   */
  startMusic(): void {
    if (this.musicInterval) return;

    // 8-step patterns
    const bass   = [55, 55, 55, 55, 82, 55, 55, 73];
    const lead   = [0, 440, 0, 660, 0, 550, 0, 880];
    const accent = [220, 0, 165, 0, 220, 0, 196, 0];
    const perc   = [1, 0, 0, 0, 1, 0, 0, 0]; // noise hit pattern

    let step = 0;
    this.musicInterval = setInterval(() => {
      if (this.muted) return;
      const ctx = this.getCtx();
      if (ctx.state === 'suspended') return;

      // Bass pulse — always on
      this.tone(bass[step % bass.length], 0.19, 'square', 0.055);

      // Melodic lead — sparse staccato
      const ln = lead[step % lead.length];
      if (ln > 0) this.tone(ln, 0.07, 'square', 0.035, 0.01);

      // Mid accent
      const an = accent[step % accent.length];
      if (an > 0) this.tone(an, 0.12, 'sawtooth', 0.025, 0.005);

      // Noise percussion on beats 1 & 5
      if (perc[step % perc.length]) this.noiseBurst(0.05, 0, 700);

      step++;
    }, 200);
  }

  stopMusic(): void {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}
