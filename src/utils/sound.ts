import type { PunishmentId } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  public muted = false;
  public musicEnabled = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public startMusic() {
    if (this.bgmTimer !== null) return;
    this.musicEnabled = true;
    const bass = [130.81, 130.81, 164.81, 196.0, 174.61, 174.61, 196.0, 146.83];
    const lead = [523.25, 659.25, 783.99, 659.25, 698.46, 880.0, 783.99, 587.33];
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.musicEnabled) return;
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const idx = this.bgmStep % bass.length;
      this.bgmStep += 1;

      // Soft marimba bounce
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(lead[idx], now);
      gain.gain.setValueAtTime(0.025, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);

      if (idx % 2 === 0) {
        const b = ctx.createOscillator();
        const bg = ctx.createGain();
        b.type = 'sine';
        b.frequency.setValueAtTime(bass[idx], now);
        bg.gain.setValueAtTime(0.035, now);
        bg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        b.connect(bg);
        bg.connect(ctx.destination);
        b.start(now);
        b.stop(now + 0.24);
      }
    }, 240);
  }

  public stopMusic() {
    this.musicEnabled = false;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public playClick() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.045);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playCannonFire() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Punchy arcade THOOM!
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.16);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);

    this.playNoiseBurst(ctx, now, 0.12, 700, 0.18);
  }

  public playBubblePop(streak = 1) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
    const base = scale[Math.min(scale.length - 1, Math.max(0, streak - 1))];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base * 0.7, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.4, now + 0.07);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playCorrect(streak = 1) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const shift = Math.pow(1.06, Math.min(streak, 6));
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq * shift, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  public playWrongTaunt() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Cheeky HA-HA-HA teasing bursts + sad slide
    [0, 0.12, 0.24].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const f = 380 - i * 48;
      osc.frequency.setValueAtTime(f, now + offset);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + offset + 0.09);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1250, now + offset);
      gain.gain.setValueAtTime(0.09, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.11);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.12);
    });
  }

  public playPunishment(id: PunishmentId) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (id === 'dunk') {
      const whistle = ctx.createOscillator();
      const wGain = ctx.createGain();
      whistle.type = 'sine';
      whistle.frequency.setValueAtTime(980, now);
      whistle.frequency.exponentialRampToValueAtTime(140, now + 0.34);
      wGain.gain.setValueAtTime(0.14, now);
      wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      whistle.connect(wGain);
      wGain.connect(ctx.destination);
      whistle.start(now);
      whistle.stop(now + 0.38);

      // Juicy water SPLASH + bubbles
      this.playNoiseBurst(ctx, now + 0.28, 0.52, 1300, 0.28);
      [0.36, 0.44, 0.52].forEach((t, i) => {
        const b = ctx.createOscillator();
        const bg = ctx.createGain();
        b.type = 'sine';
        b.frequency.setValueAtTime(360 + i * 110, now + t);
        b.frequency.exponentialRampToValueAtTime(760 + i * 140, now + t + 0.08);
        bg.gain.setValueAtTime(0.09, now + t);
        bg.gain.exponentialRampToValueAtTime(0.001, now + t + 0.09);
        b.connect(bg);
        bg.connect(ctx.destination);
        b.start(now + t);
        b.stop(now + t + 0.1);
      });
      return;
    }

    if (id === 'slap') {
      // Crisp foam WHAP + spring wobble + dizzy birds!
      this.playNoiseBurst(ctx, now + 0.12, 0.09, 2800, 0.32);
      const body = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(280, now + 0.12);
      body.frequency.exponentialRampToValueAtTime(80, now + 0.22);
      bodyGain.gain.setValueAtTime(0.24, now + 0.12);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      body.connect(bodyGain);
      bodyGain.connect(ctx.destination);
      body.start(now + 0.12);
      body.stop(now + 0.26);

      // Dizzy bird chirps
      [0.26, 0.38, 0.5].forEach((t) => {
        const bird = ctx.createOscillator();
        const bg = ctx.createGain();
        bird.type = 'sine';
        bird.frequency.setValueAtTime(1400, now + t);
        bird.frequency.exponentialRampToValueAtTime(2100, now + t + 0.05);
        bird.frequency.exponentialRampToValueAtTime(1250, now + t + 0.09);
        bg.gain.setValueAtTime(0.06, now + t);
        bg.gain.exponentialRampToValueAtTime(0.001, now + t + 0.1);
        bird.connect(bg);
        bg.connect(ctx.destination);
        bird.start(now + t);
        bird.stop(now + t + 0.11);
      });
      return;
    }

    if (id === 'pie') {
      this.playNoiseBurst(ctx, now + 0.04, 0.16, 1000, 0.16);
      this.playNoiseBurst(ctx, now + 0.24, 0.26, 620, 0.3);
      return;
    }

    if (id === 'slime') {
      [420, 310, 520, 260, 620].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.08;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.5, t + 0.075);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.095);
      });
      return;
    }

    // Spring ejector BOING!
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now + 0.04);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.3);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.65);
    gain.gain.setValueAtTime(0.12, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(800, now + 0.04);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + 0.04);
    osc.stop(now + 0.7);
  }

  public playFeverFanfare() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.04;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  public playVictory() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1318.5];
    const times = [0, 0.08, 0.16, 0.25, 0.36, 0.46];
    const durs = [0.08, 0.08, 0.08, 0.1, 0.09, 0.5];
    melody.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + times[i];
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + durs[i]);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + durs[i] + 0.02);
    });
    // Crowd cheer burst
    this.playNoiseBurst(ctx, now + 0.32, 0.65, 1600, 0.12);
  }

  private playNoiseBurst(
    ctx: AudioContext,
    startTime: number,
    duration: number,
    filterFreq: number,
    volume: number,
  ) {
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, startTime);
    filter.Q.setValueAtTime(0.75, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(startTime);
    noise.stop(startTime + duration + 0.02);
  }
}

export const soundEngine = new SoundEngine();
