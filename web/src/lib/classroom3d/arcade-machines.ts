export type ArcadeMachineId =
  | "turbo_racer"
  | "claw_gacha"
  | "rhythm_ddr"
  | "air_hockey"
  | "hoop_shot"
  | "minesweeper"
  | "bug_defense"
  | "pac_coder";

export type ArcadeCabinetKind =
  | "racing_pod"
  | "claw_glass"
  | "dance_stage"
  | "hockey_table"
  | "basketball_cage"
  | "upright_cabinet";

export type ArcadeRankTier = "none" | "bronze" | "silver" | "gold" | "diamond";

export interface ArcadeMachineMeta {
  id: ArcadeMachineId;
  machineNumber: number;
  seatId: string;
  emoji: string;
  name: string;
  shortName: string;
  cabinetKind: ArcadeCabinetKind;
  accentHex: string;
  secondaryHex: string;
  tagline: string;
  controlsHint: string;
  /** Ngưỡng điểm đạt huy hiệu: [Đồng, Bạc, Vàng, Kim Cương] */
  rankThresholds: [number, number, number, number];
  /** Tọa độ đặt máy trong Phòng Game Arcade 3D (0 chồng lấn, hành lang rộng) */
  pos: { x: number; z: number; yaw: number; seatOffsetZ: number; seatOffsetX?: number };
}

export const ARCADE_MACHINES: ArcadeMachineMeta[] = [
  {
    id: "turbo_racer",
    machineNumber: 1,
    seatId: "seat-arcade-1",
    emoji: "🏎️",
    name: "Đua Xe Turbo Outrun",
    shortName: "Đua Xe Turbo",
    cabinetKind: "racing_pod",
    accentHex: "#EF4444",
    secondaryHex: "#F59E0B",
    tagline: "Phóng siêu xe 4 làn cao tốc, ăn bình Nitro & lách xe tốc độ 260 km/h",
    controlsHint: "A/D hoặc ←/→ chuyển làn · Giữ W / Space bật Nitro tăng tốc!",
    rankThresholds: [300, 800, 1600, 2800],
    pos: { x: -8.6, z: -4.2, yaw: 0, seatOffsetZ: 1.55 },
  },
  {
    id: "claw_gacha",
    machineNumber: 2,
    seatId: "seat-arcade-2",
    emoji: "🧸",
    name: "Máy Gắp Thú Gacha 3D",
    shortName: "Gắp Thú Gacha",
    cabinetKind: "claw_glass",
    accentHex: "#EC4899",
    secondaryHex: "#F472B6",
    tagline: "Căn chuẩn cần gắp cơ khí sưu tầm đủ 12 linh vật lập trình hiếm (R → UR)",
    controlsHint: "A/D hoặc ←/→ di chuyển cần gắp · Space hoặc nút GẮP để thả móc!",
    rankThresholds: [150, 450, 900, 1600],
    pos: { x: -3.1, z: -4.4, yaw: 0, seatOffsetZ: 1.55 },
  },
  {
    id: "rhythm_ddr",
    machineNumber: 3,
    seatId: "seat-arcade-3",
    emoji: "💃",
    name: "Sàn Nhảy Rhythm 4 Phím",
    shortName: "Sàn Nhảy DDR",
    cabinetKind: "dance_stage",
    accentHex: "#06B6D4",
    secondaryHex: "#F43F5E",
    tagline: "Bắt chuẩn nhịp 4 mũi tên âm nhạc Chiptune & nổ chuỗi PERFECT Combo!",
    controlsHint: "Bấm ← ↓ ↑ → (hoặc D F J K) đúng lúc mũi tên chạm vạch sáng!",
    rankThresholds: [600, 1500, 2800, 4500],
    pos: { x: 3.1, z: -4.4, yaw: 0, seatOffsetZ: 1.7 },
  },
  {
    id: "hoop_shot",
    machineNumber: 4,
    seatId: "seat-arcade-4",
    emoji: "🏀",
    name: "Bóng Rổ Siêu Xạ Thủ",
    shortName: "Bóng Rổ Arcade",
    cabinetKind: "basketball_cage",
    accentHex: "#F97316",
    secondaryHex: "#FBBF24",
    tagline: "Căn góc ném Swish không chạm vành x2 điểm & kích hoạt bóng lửa On-Fire!",
    controlsHint: "Di chuột căn đường đạn & Click ném bóng (3+ rổ liên tiếp = Bóng Lửa!)",
    rankThresholds: [120, 280, 500, 800],
    pos: { x: 8.6, z: -4.2, yaw: 0, seatOffsetZ: 1.75 },
  },
  {
    id: "air_hockey",
    machineNumber: 5,
    seatId: "seat-arcade-5",
    emoji: "🏒",
    name: "Đấu Trường Air Hockey AI",
    shortName: "Air Hockey",
    cabinetKind: "hockey_table",
    accentHex: "#38BDF8",
    secondaryHex: "#34D399",
    tagline: "Phản xạ thần tốc trên bàn khúc côn cầu khí đệm phát sáng chạm 7 bàn thắng",
    controlsHint: "Di chuột trực tiếp trên nửa sân dưới để đỡ và đập đĩa Puck vào khung thành!",
    rankThresholds: [200, 500, 900, 1400],
    pos: { x: -8.4, z: 3.8, yaw: 0, seatOffsetZ: 1.85 },
  },
  {
    id: "minesweeper",
    machineNumber: 6,
    seatId: "seat-arcade-6",
    emoji: "💣",
    name: "Dò Mìn Logic Pro",
    shortName: "Dò Mìn Logic",
    cabinetKind: "upright_cabinet",
    accentHex: "#10B981",
    secondaryHex: "#F59E0B",
    tagline: "Suy luận con số lân cận để cắm cờ toàn bộ mìn ẩn — phát mở đầu luôn an toàn!",
    controlsHint: "Click trái mở ô · Click phải (hoặc bật chế độ 🚩 Cắm cờ) để đánh dấu mìn",
    rankThresholds: [250, 600, 1100, 1800],
    pos: { x: -2.8, z: 4.0, yaw: 0, seatOffsetZ: 1.45 },
  },
  {
    id: "bug_defense",
    machineNumber: 7,
    seatId: "seat-arcade-7",
    emoji: "🏰",
    name: "Thủ Thành Diệt Bug",
    shortName: "Thủ Thành AI",
    cabinetKind: "upright_cabinet",
    accentHex: "#2B8A9C",
    secondaryHex: "#38BDF8",
    tagline: "Xây tháp Laser, Băng Giá & Pháo Plasma bảo vệ Máy Chủ qua 6 đợt tấn công!",
    controlsHint: "Chọn loại Tháp bên dưới → Click vào ô cỏ xanh cạnh đường đi để đặt/nâng cấp",
    rankThresholds: [300, 750, 1400, 2200],
    pos: { x: 2.8, z: 4.0, yaw: 0, seatOffsetZ: 1.45 },
  },
  {
    id: "pac_coder",
    machineNumber: 8,
    seatId: "seat-arcade-8",
    emoji: "👻",
    name: "Pac-Coder Săn Ngọc",
    shortName: "Pac-Coder",
    cabinetKind: "upright_cabinet",
    accentHex: "#EAB308",
    secondaryHex: "#FB7185",
    tagline: "Luồn lách mê cung ăn sạch Ngọc Code, nuốt Viên Siêu Cấp để săn ngược 4 Ghost!",
    controlsHint: "WASD hoặc phím Mũi tên để rẽ hướng · Đi xuyên đường hầm 2 bên!",
    rankThresholds: [400, 1000, 2000, 3500],
    pos: { x: 8.4, z: 4.0, yaw: 0, seatOffsetZ: 1.45 },
  },
];

export const ARCADE_MACHINE_BY_ID: Record<ArcadeMachineId, ArcadeMachineMeta> =
  Object.fromEntries(ARCADE_MACHINES.map((m) => [m.id, m])) as Record<
    ArcadeMachineId,
    ArcadeMachineMeta
  >;

export function getArcadeMachineBySeatId(
  seatId: string | null | undefined
): ArcadeMachineMeta | null {
  if (!seatId || !seatId.startsWith("seat-arcade-")) return null;
  return ARCADE_MACHINES.find((m) => m.seatId === seatId) ?? null;
}

export function computeArcadeRank(
  machineId: ArcadeMachineId,
  score: number
): { tier: ArcadeRankTier; label: string; emoji: string; colorClass: string } {
  const [bronze, silver, gold, diamond] =
    ARCADE_MACHINE_BY_ID[machineId].rankThresholds;
  if (score >= diamond) {
    return {
      tier: "diamond",
      label: "Kim Cương",
      emoji: "💎",
      colorClass: "bg-cyan-400/20 text-cyan-200 border-cyan-300/50",
    };
  }
  if (score >= gold) {
    return {
      tier: "gold",
      label: "Hạng Vàng",
      emoji: "🥇",
      colorClass: "bg-amber-400/25 text-amber-200 border-amber-300/50",
    };
  }
  if (score >= silver) {
    return {
      tier: "silver",
      label: "Hạng Bạc",
      emoji: "🥈",
      colorClass: "bg-slate-300/20 text-slate-100 border-slate-300/40",
    };
  }
  if (score >= bronze) {
    return {
      tier: "bronze",
      label: "Hạng Đồng",
      emoji: "🥉",
      colorClass: "bg-orange-500/20 text-orange-200 border-orange-400/40",
    };
  }
  return {
    tier: "none",
    label: "Tân binh",
    emoji: "🎮",
    colorClass: "bg-white/10 text-slate-300 border-white/15",
  };
}

// ======================== 1. MINESWEEPER PURE ENGINE ========================

export interface MineCell {
  x: number;
  y: number;
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacent: number;
}

export interface MineBoardState {
  cols: number;
  rows: number;
  mineCount: number;
  planted: boolean;
  status: "playing" | "won" | "lost";
  cells: MineCell[][];
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0 || 1234567;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

export function createBlankMineBoard(
  cols: number,
  rows: number,
  mineCount: number
): MineBoardState {
  const cells: MineCell[][] = Array.from({ length: rows }, (_, y) =>
    Array.from({ length: cols }, (_, x) => ({
      x,
      y,
      mine: false,
      revealed: false,
      flagged: false,
      adjacent: 0,
    }))
  );
  return {
    cols,
    rows,
    mineCount: Math.min(mineCount, Math.max(1, cols * rows - 9)),
    planted: false,
    status: "playing",
    cells,
  };
}

export function plantMinesSafeFirstClick(
  board: MineBoardState,
  safeX: number,
  safeY: number,
  seed: number = Date.now()
): MineBoardState {
  const rng = seededRandom(seed);
  const nextCells: MineCell[][] = board.cells.map((row) =>
    row.map((c) => ({ ...c, mine: false, adjacent: 0 }))
  );

  const candidates: [number, number][] = [];
  for (let y = 0; y < board.rows; y += 1) {
    for (let x = 0; x < board.cols; x += 1) {
      if (Math.abs(x - safeX) <= 1 && Math.abs(y - safeY) <= 1) continue;
      candidates.push([x, y]);
    }
  }
  for (let i = candidates.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = candidates[i];
    candidates[i] = candidates[j];
    candidates[j] = tmp;
  }

  const count = Math.min(board.mineCount, candidates.length);
  for (let i = 0; i < count; i += 1) {
    const [mx, my] = candidates[i];
    nextCells[my][mx].mine = true;
  }

  for (let y = 0; y < board.rows; y += 1) {
    for (let x = 0; x < board.cols; x += 1) {
      if (nextCells[y][x].mine) continue;
      let adj = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (
            nx >= 0 &&
            ny >= 0 &&
            nx < board.cols &&
            ny < board.rows &&
            nextCells[ny][nx].mine
          ) {
            adj += 1;
          }
        }
      }
      nextCells[y][x].adjacent = adj;
    }
  }

  return {
    ...board,
    mineCount: count,
    planted: true,
    cells: nextCells,
  };
}

export function revealMineCell(
  inputBoard: MineBoardState,
  x: number,
  y: number,
  seed: number = Date.now()
): MineBoardState {
  if (inputBoard.status !== "playing") return inputBoard;
  if (x < 0 || y < 0 || x >= inputBoard.cols || y >= inputBoard.rows) {
    return inputBoard;
  }

  const base = inputBoard.planted
    ? inputBoard
    : plantMinesSafeFirstClick(inputBoard, x, y, seed);

  const target = base.cells[y][x];
  if (target.revealed || target.flagged) return base;

  const cells = base.cells.map((row) => row.map((c) => ({ ...c })));

  if (cells[y][x].mine) {
    for (const row of cells) {
      for (const c of row) {
        if (c.mine) c.revealed = true;
      }
    }
    return { ...base, status: "lost", cells };
  }

  // Flood-fill BFS cho ô 0 mìn lân cận
  const queue: [number, number][] = [[x, y]];
  cells[y][x].revealed = true;

  while (queue.length > 0) {
    const [cx, cy] = queue.shift()!;
    if (cells[cy][cx].adjacent > 0) continue;
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if (dx === 0 && dy === 0) continue;
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= base.cols || ny >= base.rows) continue;
        const neighbor = cells[ny][nx];
        if (!neighbor.revealed && !neighbor.flagged && !neighbor.mine) {
          neighbor.revealed = true;
          if (neighbor.adjacent === 0) {
            queue.push([nx, ny]);
          }
        }
      }
    }
  }

  let unrevealedSafe = 0;
  for (const row of cells) {
    for (const c of row) {
      if (!c.mine && !c.revealed) unrevealedSafe += 1;
    }
  }

  return {
    ...base,
    status: unrevealedSafe === 0 ? "won" : "playing",
    cells,
  };
}

export function toggleMineFlag(
  board: MineBoardState,
  x: number,
  y: number
): MineBoardState {
  if (board.status !== "playing") return board;
  const cell = board.cells[y]?.[x];
  if (!cell || cell.revealed) return board;
  const cells = board.cells.map((row, ry) =>
    row.map((c, rx) => (rx === x && ry === y ? { ...c, flagged: !c.flagged } : c))
  );
  return { ...board, cells };
}

// ======================== 2. CLAW GACHA ENGINE ========================

export type GachaRarity = "R" | "SR" | "SSR" | "UR";

export interface GachaPlushie {
  id: string;
  emoji: string;
  name: string;
  rarity: GachaRarity;
  points: number;
  colorHex: string;
}

export const GACHA_PLUSHIES: GachaPlushie[] = [
  { id: "duck", emoji: "🦆", name: "Vịt Cao Su Debug", rarity: "R", points: 40, colorHex: "#FACC15" },
  { id: "penguin", emoji: "🐧", name: "Cánh Cụt Linux", rarity: "R", points: 45, colorHex: "#38BDF8" },
  { id: "turtle", emoji: "🐢", name: "Rùa Đồ Họa Python", rarity: "R", points: 45, colorHex: "#4ADE80" },
  { id: "bee", emoji: "🐝", name: "Ong Thuật Toán", rarity: "R", points: 50, colorHex: "#F59E0B" },
  { id: "cat", emoji: "🐱", name: "Mèo Scratch Cam", rarity: "SR", points: 85, colorHex: "#FB923C" },
  { id: "octopus", emoji: "🐙", name: "Bạch Tuộc GitHub", rarity: "SR", points: 90, colorHex: "#F472B6" },
  { id: "fox", emoji: "🦊", name: "Cáo Lửa WebDev", rarity: "SR", points: 95, colorHex: "#EF4444" },
  { id: "owl", emoji: "🦉", name: "Cú Đêm Full-Stack", rarity: "SR", points: 100, colorHex: "#A3E635" },
  { id: "robot", emoji: "🤖", name: "Siêu Robot Luma", rarity: "SSR", points: 180, colorHex: "#2DD4BF" },
  { id: "unicorn", emoji: "🦄", name: "Kỳ Lân Startup", rarity: "SSR", points: 200, colorHex: "#E879F9" },
  { id: "dragon", emoji: "🐉", name: "Rồng Ngọc Pixel", rarity: "UR", points: 360, colorHex: "#34D399" },
  { id: "crown_star", emoji: "👑", name: "Vương Miện Đại Kiện Tướng Code", rarity: "UR", points: 450, colorHex: "#FDE047" },
];

export function rollGachaPrize(unitRand: number, itemRand: number = unitRand): GachaPlushie {
  const clamped = Math.max(0, Math.min(0.9999, unitRand));
  const targetRarity: GachaRarity =
    clamped >= 0.92 ? "UR" : clamped >= 0.74 ? "SSR" : clamped >= 0.42 ? "SR" : "R";
  const pool = GACHA_PLUSHIES.filter((p) => p.rarity === targetRarity);
  const idx = Math.floor(Math.max(0, Math.min(0.9999, itemRand)) * pool.length);
  return pool[idx] ?? GACHA_PLUSHIES[0];
}

// ======================== 3. RHYTHM DDR ENGINE ========================

export interface RhythmNote {
  id: number;
  lane: 0 | 1 | 2 | 3; // ← ↓ ↑ →
  timeMs: number;
  freq: number;
}

export interface RhythmTrack {
  id: string;
  name: string;
  bpm: number;
  difficulty: string;
  accentHex: string;
  notes: RhythmNote[];
}

export type RhythmJudgement = "perfect" | "great" | "good" | "miss";

export function judgeRhythmHit(absDeltaMs: number): RhythmJudgement {
  if (absDeltaMs <= 65) return "perfect";
  if (absDeltaMs <= 125) return "great";
  if (absDeltaMs <= 185) return "good";
  return "miss";
}

function buildTrackNotes(bpm: number, count: number, seed: number): RhythmNote[] {
  const rng = seededRandom(seed);
  const beatMs = (60 / bpm) * 1000;
  const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
  const notes: RhythmNote[] = [];
  let prevLane = 1;
  for (let i = 0; i < count; i += 1) {
    let lane = Math.floor(rng() * 4) as 0 | 1 | 2 | 3;
    if (lane === prevLane && rng() > 0.35) {
      lane = ((lane + 1 + Math.floor(rng() * 3)) % 4) as 0 | 1 | 2 | 3;
    }
    prevLane = lane;
    notes.push({
      id: i + 1,
      lane,
      timeMs: Math.round(1400 + i * beatMs),
      freq: scale[(i + lane * 2) % scale.length],
    });
  }
  return notes;
}

export const RHYTHM_TRACKS: RhythmTrack[] = [
  {
    id: "lofi_sprint",
    name: "🎵 Cyber Sprint (Khởi động)",
    bpm: 112,
    difficulty: "Dễ · 36 nốt",
    accentHex: "#2DD4BF",
    notes: buildTrackNotes(112, 36, 101),
  },
  {
    id: "tokyo_bit",
    name: "⚡ Tokyo 8-Bit Drift",
    bpm: 136,
    difficulty: "Vừa · 48 nốt",
    accentHex: "#38BDF8",
    notes: buildTrackNotes(136, 48, 202),
  },
  {
    id: "boss_finale",
    name: "🔥 Mega Compiler Finale",
    bpm: 162,
    difficulty: "Khó · 60 nốt",
    accentHex: "#F43F5E",
    notes: buildTrackNotes(162, 60, 303),
  },
];
