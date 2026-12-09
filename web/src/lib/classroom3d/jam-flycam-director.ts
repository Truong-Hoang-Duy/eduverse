// ============================================================================
// 11. SÂN KHẤU BAN NHẠC MÙA HÈ 4 NHẠC CỤ HÒA TẤU WEBAUDIO (0 KB MP3)
// ============================================================================

export type JamInstrumentId = "synth" | "guitar" | "drums" | "bass";

export interface JamInstrumentDef {
  id: JamInstrumentId;
  emoji: string;
  name: string;
  accentHex: string;
  offsetX: number;
  offsetZ: number;
  noteLabels: [string, string, string, string, string];
}

export const JAM_STAGE_CENTER = { x: -38.5, z: 55.5 };

export const JAM_INSTRUMENTS: JamInstrumentDef[] = [
  {
    id: "synth",
    emoji: "🎹",
    name: "Đàn Synth Lead",
    accentHex: "#22D3EE",
    offsetX: -3.3,
    offsetZ: 0.4,
    noteLabels: ["Đô C5", "Rê D5", "Mi E5", "Sol G5", "La A5"],
  },
  {
    id: "guitar",
    emoji: "🎸",
    name: "Guitar Acoustic",
    accentHex: "#F59E0B",
    offsetX: -1.1,
    offsetZ: 0.8,
    noteLabels: ["Am7", "Fmaj7", "Cmaj7", "G6", "Em7"],
  },
  {
    id: "drums",
    emoji: "🥁",
    name: "Trống Beat Pad",
    accentHex: "#F43F5E",
    offsetX: 1.1,
    offsetZ: 0.8,
    noteLabels: ["Kick", "Snare", "Hi-Hat", "Clap", "Crash"],
  },
  {
    id: "bass",
    emoji: "🎷",
    name: "Bass Groove",
    accentHex: "#A855F7",
    offsetX: 3.3,
    offsetZ: 0.4,
    noteLabels: ["C2 Sub", "D2", "E2", "G2", "A2"],
  },
];

export const JAM_INSTRUMENT_BY_ID: Record<JamInstrumentId, JamInstrumentDef> =
  Object.fromEntries(JAM_INSTRUMENTS.map((i) => [i.id, i])) as Record<
    JamInstrumentId,
    JamInstrumentDef
  >;

const PENTATONIC_SYNTH_HZ = [523.25, 587.33, 659.25, 783.99, 880.0];
const GUITAR_ROOT_HZ = [220.0, 174.61, 261.63, 196.0, 164.81];
const BASS_HZ = [65.41, 73.42, 82.41, 98.0, 110.0];

let sharedJamCtx: AudioContext | null = null;

function getJamAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!sharedJamCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;
    sharedJamCtx = new Ctx();
  }
  if (sharedJamCtx.state === "suspended") {
    void sharedJamCtx.resume();
  }
  return sharedJamCtx;
}

/**
 * Phát nốt nhạc WebAudio lượng tử hóa nhẹ theo lưới 120 BPM (16th-note = 125ms)
 * giúp 4 học viên bấm phím cùng lúc luôn khớp nhịp hài hòa trên thang Ngũ Cung!
 */
export function playQuantizedJamNote(
  instrument: JamInstrumentId,
  noteIndex: number,
  muted: boolean = false
): void {
  if (muted) return;
  const ctx = getJamAudioContext();
  if (!ctx) return;

  const idx = Math.max(0, Math.min(4, Math.floor(noteIndex)));
  const grid = 0.0625; // Lưới lượng tử mượt 62.5ms (không trễ tay, vẫn bắt nhịp chuẩn)
  const start = Math.max(
    ctx.currentTime + 0.005,
    Math.ceil(ctx.currentTime / grid) * grid
  );

  if (instrument === "synth") {
    const freq = PENTATONIC_SYNTH_HZ[idx];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.22, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.45);
    return;
  }

  if (instrument === "guitar") {
    const root = GUITAR_ROOT_HZ[idx];
    [1, 1.25, 1.5].forEach((ratio, ci) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = start + ci * 0.028;
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(root * ratio, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.11, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.55);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.58);
    });
    return;
  }

  if (instrument === "bass") {
    const freq = BASS_HZ[idx];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq * 1.5, start);
    osc.frequency.exponentialRampToValueAtTime(freq, start + 0.06);
    gain.gain.setValueAtTime(0.28, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.36);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.38);
    return;
  }

  // Bộ trống tổng hợp WebAudio (Kick / Snare / Hi-Hat / Clap / Crash)
  if (idx === 0) {
    // Kick drum
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(150, start);
    osc.frequency.exponentialRampToValueAtTime(42, start + 0.14);
    gain.gain.setValueAtTime(0.36, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.2);
  } else {
    const dur = idx === 4 ? 0.38 : idx === 2 ? 0.06 : 0.14;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = idx === 2 ? "highpass" : "bandpass";
    filter.frequency.value = idx === 2 ? 6500 : idx === 4 ? 3200 : 1400;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(start);
  }
}

// ============================================================================
// 12. ĐƯỜNG BAY DRONE FLYCAM KỶ YẾU 3D & HẸN GIỜ GIẢI LAO TỰ ĐỘNG KHÓA PHÒNG
// ============================================================================

export const FLYCAM_TOUR_DURATION_MS = 11_500;

export interface FlycamKeyframe {
  cam: [number, number, number];
  look: [number, number, number];
  caption: string;
}

export const FLYCAM_TOUR_KEYFRAMES: FlycamKeyframe[] = [
  {
    cam: [68, 18, 92],
    look: [24, 2, 48],
    caption: "🌅 Bến Du Thuyền Sunset Marina & Bờ Biển Địa Trung Hải",
  },
  {
    cam: [8, 15, 78],
    look: [0, 2, 24],
    caption: "🏖️ Vịnh Bãi Tắm Cát Vàng & Sân Vận Động Trung Tâm",
  },
  {
    cam: [28, 18, 22],
    look: [0, 2, 0],
    caption: "⛲ Quảng Trường Đài Phun Nước & Đội Hình Cả Lớp",
  },
  {
    cam: [58, 16, -6],
    look: [42, 3, -22],
    caption: "🚀 Phố Triển Lãm Sản Phẩm Cuối Khóa & Sân Khấu Demo Day",
  },
  {
    cam: [-18, 20, -4],
    look: [-32, 3, -22],
    caption: "🏫 Tòa Học Viện Lập Trình CodeLuma & Phòng Lab AI",
  },
  {
    cam: [0, 44, 62],
    look: [0, 0, -4],
    caption: "✦ Toàn Cảnh Đại Đô Thị Học Viện CodeLuma 360° ✦",
  },
];

export function sampleFlycamTourPose(progress01: number): {
  camX: number;
  camY: number;
  camZ: number;
  lookX: number;
  lookY: number;
  lookZ: number;
  caption: string;
} {
  const clamped = Math.max(0, Math.min(1, progress01));
  // Smoothstep nhẹ ở hai đầu hành trình
  const t = clamped * clamped * (3 - 2 * clamped);
  const maxIdx = FLYCAM_TOUR_KEYFRAMES.length - 1;
  const scaled = t * maxIdx;
  const i0 = Math.min(maxIdx, Math.floor(scaled));
  const i1 = Math.min(maxIdx, i0 + 1);
  const f = scaled - i0;
  const sf = f * f * (3 - 2 * f);

  const k0 = FLYCAM_TOUR_KEYFRAMES[i0];
  const k1 = FLYCAM_TOUR_KEYFRAMES[i1];

  return {
    camX: k0.cam[0] + (k1.cam[0] - k0.cam[0]) * sf,
    camY: k0.cam[1] + (k1.cam[1] - k0.cam[1]) * sf,
    camZ: k0.cam[2] + (k1.cam[2] - k0.cam[2]) * sf,
    lookX: k0.look[0] + (k1.look[0] - k0.look[0]) * sf,
    lookY: k0.look[1] + (k1.look[1] - k0.look[1]) * sf,
    lookZ: k0.look[2] + (k1.look[2] - k0.look[2]) * sf,
    caption: sf < 0.5 ? k0.caption : k1.caption,
  };
}

export function evaluateBreakTimerStatus(
  breakEndsAt: number | null | undefined,
  now: number = Date.now()
): {
  active: boolean;
  remainingSec: number;
  formattedMmSs: string;
  isUrgentLast30s: boolean;
  isExpired: boolean;
} {
  if (!breakEndsAt || breakEndsAt <= 0) {
    return {
      active: false,
      remainingSec: 0,
      formattedMmSs: "00:00",
      isUrgentLast30s: false,
      isExpired: false,
    };
  }
  const diffMs = breakEndsAt - now;
  if (diffMs <= 0) {
    return {
      active: false,
      remainingSec: 0,
      formattedMmSs: "00:00",
      isUrgentLast30s: false,
      isExpired: true,
    };
  }
  const remainingSec = Math.ceil(diffMs / 1000);
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  return {
    active: true,
    remainingSec,
    formattedMmSs: `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`,
    isUrgentLast30s: remainingSec <= 30,
    isExpired: false,
  };
}
