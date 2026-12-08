/**
 * Bộ tổng hợp âm thanh WebAudio siêu nhẹ (~0 KB tệp MP3) cho CodeLuma 3D (Giai đoạn 6).
 * Sinh trực tiếp tiếng bước chân, nhảy, vỗ tay, pháo hoa, chuông tập trung, đập bug,
 * chụp ảnh kỷ niệm và vòng nhạc lofi ngũ cung êm dịu — an toàn tuyệt đối khi SSR hoặc bị chặn autoplay.
 */

type SoundName =
  | "step"
  | "jump"
  | "jump_pad"
  | "turbo"
  | "spark_throw"
  | "spark_hit"
  | "boss_hit"
  | "laser_zap"
  | "gem_pickup"
  | "lava_drop"
  | "clap"
  | "fireworks"
  | "bell"
  | "bug_smash"
  | "quiz_tick"
  | "quiz_win"
  | "quiz_wrong"
  | "kick"
  | "goal"
  | "shutter"
  | "key_tap";

class ClassroomAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.45;
  private lofiTimer: number | null = null;
  private lofiEnabled = false;
  private lofiStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopLofi();
    } else if (this.lofiEnabled) {
      this.startLofiLoop();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  setLofi(enabled: boolean): void {
    this.lofiEnabled = enabled;
    if (enabled && !this.muted) {
      this.startLofiLoop();
    } else {
      this.stopLofi();
    }
  }

  play(sound: SoundName): void {
    if (this.muted || this.volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const vol = this.volume;

    switch (sound) {
      case "step":
        this.tone(ctx, 130 + Math.random() * 25, 0.045, "triangle", vol * 0.09, now);
        break;
      case "jump":
        this.sweep(ctx, 240, 560, 0.16, "sine", vol * 0.22, now);
        break;
      case "jump_pad":
        this.sweep(ctx, 180, 980, 0.26, "triangle", vol * 0.28, now);
        this.tone(ctx, 1046.5, 0.14, "sine", vol * 0.18, now + 0.12);
        break;
      case "turbo":
        this.sweep(ctx, 360, 1240, 0.24, "sawtooth", vol * 0.14, now);
        break;
      case "spark_throw":
        this.sweep(ctx, 720, 1180, 0.1, "triangle", vol * 0.18, now);
        break;
      case "spark_hit":
        this.tone(ctx, 880, 0.08, "sine", vol * 0.22, now);
        this.tone(ctx, 1320, 0.12, "triangle", vol * 0.2, now + 0.05);
        break;
      case "boss_hit":
        this.sweep(ctx, 420, 95, 0.18, "sawtooth", vol * 0.24, now);
        this.noiseBurst(ctx, 0.12, vol * 0.2, now + 0.02, 1100);
        break;
      case "laser_zap":
        this.sweep(ctx, 540, 140, 0.22, "sawtooth", vol * 0.22, now);
        break;
      case "gem_pickup":
        this.tone(ctx, 783.99, 0.08, "triangle", vol * 0.22, now);
        this.tone(ctx, 1174.66, 0.14, "sine", vol * 0.24, now + 0.06);
        break;
      case "lava_drop":
        this.sweep(ctx, 190, 65, 0.28, "sawtooth", vol * 0.2, now);
        break;
      case "clap":
        this.noiseBurst(ctx, 0.06, vol * 0.18, now, 1400);
        this.noiseBurst(ctx, 0.06, vol * 0.15, now + 0.11, 1600);
        break;
      case "fireworks":
        this.sweep(ctx, 320, 880, 0.14, "sine", vol * 0.16, now);
        this.noiseBurst(ctx, 0.28, vol * 0.24, now + 0.15, 900);
        this.tone(ctx, 1046.5, 0.2, "triangle", vol * 0.16, now + 0.18);
        break;
      case "bell":
        this.tone(ctx, 880, 0.55, "sine", vol * 0.28, now);
        this.tone(ctx, 1318.5, 0.45, "sine", vol * 0.2, now + 0.08);
        this.tone(ctx, 1760, 0.5, "triangle", vol * 0.15, now + 0.16);
        break;
      case "bug_smash":
        this.sweep(ctx, 520, 140, 0.12, "square", vol * 0.18, now);
        this.tone(ctx, 660, 0.09, "triangle", vol * 0.16, now + 0.07);
        break;
      case "quiz_tick":
        this.tone(ctx, 740, 0.06, "sine", vol * 0.14, now);
        break;
      case "quiz_win":
        this.tone(ctx, 523.25, 0.14, "triangle", vol * 0.22, now);
        this.tone(ctx, 659.25, 0.14, "triangle", vol * 0.22, now + 0.11);
        this.tone(ctx, 783.99, 0.18, "triangle", vol * 0.24, now + 0.22);
        this.tone(ctx, 1046.5, 0.35, "sine", vol * 0.26, now + 0.34);
        break;
      case "quiz_wrong":
        this.sweep(ctx, 280, 170, 0.26, "sawtooth", vol * 0.14, now);
        break;
      case "kick":
        this.sweep(ctx, 180, 65, 0.09, "sine", vol * 0.26, now);
        break;
      case "goal":
        this.tone(ctx, 587.33, 0.14, "triangle", vol * 0.24, now);
        this.tone(ctx, 783.99, 0.14, "triangle", vol * 0.24, now + 0.12);
        this.tone(ctx, 1174.66, 0.4, "sine", vol * 0.26, now + 0.24);
        break;
      case "shutter":
        this.noiseBurst(ctx, 0.045, vol * 0.25, now, 2200);
        this.tone(ctx, 1200, 0.04, "sine", vol * 0.14, now + 0.03);
        break;
      case "key_tap":
        this.tone(ctx, 420 + Math.random() * 140, 0.025, "triangle", vol * 0.06, now);
        break;
    }
  }

  private startLofiLoop(): void {
    if (typeof window === "undefined" || this.lofiTimer !== null) return;
    // Hợp âm ngũ cung êm dịu (C major 9 / A minor 7 / F major 7 / G6)
    const chords = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
    ];
    const playChord = () => {
      if (this.muted || !this.lofiEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const notes = chords[this.lofiStep % chords.length];
      this.lofiStep += 1;
      const now = ctx.currentTime;
      notes.forEach((freq, idx) => {
        this.tone(ctx, freq, 1.85, "sine", this.volume * 0.035, now + idx * 0.05);
      });
    };
    playChord();
    this.lofiTimer = window.setInterval(playChord, 2200);
  }

  private stopLofi(): void {
    if (this.lofiTimer !== null && typeof window !== "undefined") {
      window.clearInterval(this.lofiTimer);
      this.lofiTimer = null;
    }
  }

  dispose(): void {
    this.stopLofi();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  private tone(
    ctx: AudioContext,
    freq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    startTime: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private sweep(
    ctx: AudioContext,
    fromFreq: number,
    toFreq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    startTime: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fromFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, toFreq), startTime + duration);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private noiseBurst(
    ctx: AudioContext,
    duration: number,
    gainPeak: number,
    startTime: number,
    filterHz: number
  ): void {
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(filterHz, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(startTime);
  }
}

export const classroomAudio = new ClassroomAudioEngine();
