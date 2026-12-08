export type DeskStationId =
  | "vscode"
  | "snake"
  | "flappy"
  | "breakout"
  | "memory"
  | "typing"
  | "game2048"
  | "whack"
  | "tetris"
  | "pixel_art"
  | "piano"
  | "space_shooter"
  | "maze"
  | "caro"
  | "simon"
  | "particles";

export type DeskStationCategory = "code" | "arcade" | "puzzle" | "creative";

export interface DeskStationMeta {
  id: DeskStationId;
  /** Số thứ tự máy mặc định (1..16) */
  defaultDeskNumber: number;
  emoji: string;
  name: string;
  shortName: string;
  category: DeskStationCategory;
  accentHex: string;
  screenBgHex: string;
  tagline: string;
  controlsHint: string;
}

/** 16 trạm máy vi tính độc lập — mỗi bàn 1 màn hình & 1 game/ứng dụng khác nhau hoàn toàn! */
export const DESK_STATIONS: DeskStationMeta[] = [
  {
    id: "vscode",
    defaultDeskNumber: 1,
    emoji: "💻",
    name: "CodeLuma VS Code",
    shortName: "VS Code",
    category: "code",
    accentHex: "#007ACC",
    screenBgHex: "#1E1E1E",
    tagline: "Chạy Python, HTML/JS Live Preview & mod mini-game trực tiếp",
    controlsHint: "Gõ code trực tiếp · Bấm Chạy để xem kết quả",
  },
  {
    id: "snake",
    defaultDeskNumber: 2,
    emoji: "🐍",
    name: "Rắn Săn Mồi Neon",
    shortName: "Rắn Săn Mồi",
    category: "arcade",
    accentHex: "#22C55E",
    screenBgHex: "#0B1F1A",
    tagline: "Điều khiển chú rắn lập trình ăn táo code & lập kỷ lục dài nhất",
    controlsHint: "Phím WASD / Mũi tên đổi hướng · Space tạm dừng",
  },
  {
    id: "flappy",
    defaultDeskNumber: 3,
    emoji: "🐦",
    name: "Flappy Bug",
    shortName: "Flappy Bug",
    category: "arcade",
    accentHex: "#F59E0B",
    screenBgHex: "#0E2D3D",
    tagline: "Bay lượn vượt qua các cổng tường lửa xanh không chạm cột",
    controlsHint: "Click chuột hoặc nhấn Space / W để vỗ cánh",
  },
  {
    id: "breakout",
    defaultDeskNumber: 4,
    emoji: "🧱",
    name: "Phá Gạch Breakout",
    shortName: "Phá Gạch",
    category: "arcade",
    accentHex: "#E07A5F",
    screenBgHex: "#132230",
    tagline: "Di chuyển thanh đỡ bóng phá sạch 5 hàng gạch đa sắc",
    controlsHint: "Di chuột hoặc dùng phím A/D, ←/→ điều khiển thanh đỡ",
  },
  {
    id: "memory",
    defaultDeskNumber: 5,
    emoji: "🃏",
    name: "Lật Thẻ Lập Trình",
    shortName: "Lật Thẻ 4×4",
    category: "puzzle",
    accentHex: "#2B8A9C",
    screenBgHex: "#112633",
    tagline: "Ghi nhớ & ghép đủ 8 cặp biểu tượng công nghệ với ít lượt nhất",
    controlsHint: "Click lật 2 thẻ liên tiếp để tìm cặp giống nhau",
  },
  {
    id: "typing",
    defaultDeskNumber: 6,
    emoji: "⌨️",
    name: "Đua Gõ Code Siêu Tốc",
    shortName: "Đua Gõ Code",
    category: "code",
    accentHex: "#38BDF8",
    screenBgHex: "#0F1E2E",
    tagline: "Thử thách tốc độ gõ từ khóa lập trình trong 45 giây (WPM)",
    controlsHint: "Gõ đúng từ hiện trên màn hình · Giữ chuỗi Combo cao!",
  },
  {
    id: "game2048",
    defaultDeskNumber: 7,
    emoji: "🔢",
    name: "2048 Logic",
    shortName: "2048 Logic",
    category: "puzzle",
    accentHex: "#E9A944",
    screenBgHex: "#2A241E",
    tagline: "Trượt và ghép các ô số giống nhau để chạm mốc 2048",
    controlsHint: "Dùng WASD / Mũi tên hoặc nút mũi tên để trượt ô số",
  },
  {
    id: "whack",
    defaultDeskNumber: 8,
    emoji: "🔨",
    name: "Đập Chuột Bug",
    shortName: "Đập Bug",
    category: "arcade",
    accentHex: "#F43F5E",
    screenBgHex: "#1D242B",
    tagline: "Đập nhanh Bug đỏ (+10) & Bug vàng (+30), né Vịt cao su (-10)!",
    controlsHint: "Click nhanh vào các con Bug trồi lên trong 30 giây",
  },
  {
    id: "tetris",
    defaultDeskNumber: 9,
    emoji: "🧩",
    name: "Xếp Gạch Block Drop",
    shortName: "Xếp Gạch",
    category: "arcade",
    accentHex: "#06B6D4",
    screenBgHex: "#0E1A26",
    tagline: "Xếp khít các khối gạch lập trình để xóa hàng & ăn combo",
    controlsHint: "←/→ di chuyển · ↑/W xoay khối · ↓ thả nhanh · Space rơi thẳng",
  },
  {
    id: "pixel_art",
    defaultDeskNumber: 10,
    emoji: "🎨",
    name: "Xưởng Vẽ Pixel Art",
    shortName: "Vẽ Pixel Art",
    category: "creative",
    accentHex: "#EC4899",
    screenBgHex: "#1C242C",
    tagline: "Tự vẽ nhân vật 8-bit trên lưới 16×16 & tải ảnh PNG về máy",
    controlsHint: "Chọn màu rồi kéo chuột để vẽ · Có sẵn 3 mẫu & nút xuất PNG",
  },
  {
    id: "piano",
    defaultDeskNumber: 11,
    emoji: "🎹",
    name: "Đàn Piano & Synth 8-Bit",
    shortName: "Đàn Piano",
    category: "creative",
    accentHex: "#10B981",
    screenBgHex: "#102422",
    tagline: "Chơi đàn piano 3 chất âm kèm 4 bản nhạc mẫu hướng dẫn phím",
    controlsHint: "Click phím đàn hoặc gõ A W S E D F T G Y H U J K",
  },
  {
    id: "space_shooter",
    defaultDeskNumber: 12,
    emoji: "🚀",
    name: "Bắn Tàu Không Gian",
    shortName: "Bắn Tàu 8-Bit",
    category: "arcade",
    accentHex: "#3B82F6",
    screenBgHex: "#0B1526",
    tagline: "Lái phi thuyền CodeLuma bắn hạ từng đợt tàu Bug vũ trụ",
    controlsHint: "A/D hoặc ←/→ di chuyển · Space hoặc tự động bắn laser",
  },
  {
    id: "maze",
    defaultDeskNumber: 13,
    emoji: "🧭",
    name: "Mê Cung Robot",
    shortName: "Mê Cung",
    category: "puzzle",
    accentHex: "#14B8A6",
    screenBgHex: "#0C2428",
    tagline: "Dẫn đường cho Robot nhặt đủ 3 sao năng lượng và thoát mê cung",
    controlsHint: "WASD / Mũi tên di chuyển · Mỗi màn sinh mê cung mới 100%",
  },
  {
    id: "caro",
    defaultDeskNumber: 14,
    emoji: "❌",
    name: "Cờ Caro AI 5×5",
    shortName: "Cờ Caro AI",
    category: "puzzle",
    accentHex: "#E07A5F",
    screenBgHex: "#1E293B",
    tagline: "Đấu trí xếp 4 quân liên tiếp (ngang/dọc/chéo) thắng Bot AI",
    controlsHint: "Click vào ô trống để đánh X · Bot tự chặn và tấn công",
  },
  {
    id: "simon",
    defaultDeskNumber: 15,
    emoji: "🌈",
    name: "Simon Ghi Nhớ Màu",
    shortName: "Nhớ Màu Simon",
    category: "puzzle",
    accentHex: "#F59E0B",
    screenBgHex: "#16202A",
    tagline: "Quan sát chuỗi màu phát sáng kèm giai điệu rồi bấm lặp lại chuẩn xác",
    controlsHint: "Bấm Bắt đầu · Lặp lại đúng thứ tự 4 ô màu sáng lên",
  },
  {
    id: "particles",
    defaultDeskNumber: 16,
    emoji: "🎆",
    name: "Phòng Thí Nghiệm Pháo Hoa",
    shortName: "Pháo Hoa Hạt",
    category: "creative",
    accentHex: "#F97316",
    screenBgHex: "#0D1824",
    tagline: "Bắn pháo hoa, tạo xoáy trọng lực và vẽ vệt ánh sáng vật lý 2D",
    controlsHint: "Click hoặc kéo chuột trên màn hình để phóng chùm hạt phát sáng",
  },
];

export const DESK_STATION_BY_ID: Record<DeskStationId, DeskStationMeta> =
  Object.fromEntries(DESK_STATIONS.map((s) => [s.id, s])) as Record<
    DeskStationId,
    DeskStationMeta
  >;

export function getDeskStationByIndex(zeroBasedIndex: number): DeskStationMeta {
  const safe =
    ((zeroBasedIndex % DESK_STATIONS.length) + DESK_STATIONS.length) %
    DESK_STATIONS.length;
  return DESK_STATIONS[safe];
}

export function getDeskNumberFromSeatId(
  seatId: string | null | undefined
): number {
  if (!seatId) return 1;
  const match = /^seat-desk-(\d+)$/.exec(seatId);
  if (!match) return 1;
  return Math.max(1, Number.parseInt(match[1], 10));
}

export function getDeskStationBySeatId(
  seatId: string | null | undefined
): DeskStationMeta {
  const deskNum = getDeskNumberFromSeatId(seatId);
  return getDeskStationByIndex(deskNum - 1);
}

// ======================== PURE TESTABLE GAME LOGIC ========================

function seededRng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

// --- 1. Memory Match Deck ---
export interface MemoryCard {
  id: number;
  symbol: string;
  label: string;
  flipped: boolean;
  matched: boolean;
}

const MEMORY_SYMBOLS: [string, string][] = [
  ["🐍", "Python"],
  ["⚛️", "React"],
  ["🚀", "Deploy"],
  ["💎", "Gem"],
  ["🤖", "AI Bot"],
  ["🔥", "Streak"],
  ["🎮", "Game"],
  ["🧩", "Logic"],
];

export function createMemoryDeck(seed: number = Date.now()): MemoryCard[] {
  const rng = seededRng(seed);
  const raw = [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS].map(([symbol, label], idx) => ({
    id: idx,
    symbol,
    label,
    flipped: false,
    matched: false,
  }));
  for (let i = raw.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [raw[i], raw[j]] = [raw[j], raw[i]];
  }
  return raw;
}

// --- 2. 2048 Logic ---
export type Grid2048 = number[][];
export type MoveDir = "up" | "down" | "left" | "right";

export function createEmpty2048Grid(): Grid2048 {
  return Array.from({ length: 4 }, () => [0, 0, 0, 0]);
}

export function spawn2048Tile(
  grid: Grid2048,
  rng: () => number = Math.random
): Grid2048 {
  const next = grid.map((r) => [...r]);
  const empty: [number, number][] = [];
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      if (next[r][c] === 0) empty.push([r, c]);
    }
  }
  if (empty.length === 0) return next;
  const [rr, cc] = empty[Math.floor(rng() * empty.length)];
  next[rr][cc] = rng() < 0.88 ? 2 : 4;
  return next;
}

function slideLineLeft(line: number[]): { line: number[]; scoreDelta: number } {
  const nonZero = line.filter((v) => v !== 0);
  const merged: number[] = [];
  let scoreDelta = 0;
  for (let i = 0; i < nonZero.length; i += 1) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const val = nonZero[i] * 2;
      merged.push(val);
      scoreDelta += val;
      i += 1;
    } else {
      merged.push(nonZero[i]);
    }
  }
  while (merged.length < 4) merged.push(0);
  return { line: merged, scoreDelta };
}

export function has2048Moves(grid: Grid2048): boolean {
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      if (grid[r][c] === 0) return true;
      if (r < 3 && grid[r][c] === grid[r + 1][c]) return true;
      if (c < 3 && grid[r][c] === grid[r][c + 1]) return true;
    }
  }
  return false;
}

export function slide2048Grid(
  grid: Grid2048,
  dir: MoveDir
): {
  grid: Grid2048;
  scoreDelta: number;
  moved: boolean;
  won: boolean;
} {
  const next = createEmpty2048Grid();
  let scoreDelta = 0;

  if (dir === "left" || dir === "right") {
    for (let r = 0; r < 4; r += 1) {
      const row = dir === "left" ? [...grid[r]] : [...grid[r]].reverse();
      const res = slideLineLeft(row);
      scoreDelta += res.scoreDelta;
      next[r] = dir === "left" ? res.line : res.line.reverse();
    }
  } else {
    for (let c = 0; c < 4; c += 1) {
      const col = [grid[0][c], grid[1][c], grid[2][c], grid[3][c]];
      const ordered = dir === "up" ? col : col.reverse();
      const res = slideLineLeft(ordered);
      scoreDelta += res.scoreDelta;
      const finalCol = dir === "up" ? res.line : res.line.reverse();
      for (let r = 0; r < 4; r += 1) next[r][c] = finalCol[r];
    }
  }

  let moved = false;
  let won = false;
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      if (next[r][c] !== grid[r][c]) moved = true;
      if (next[r][c] >= 2048) won = true;
    }
  }

  return { grid: next, scoreDelta, moved, won };
}

// --- 3. Solvable Procedural Maze (DFS Recursive Backtracker) ---
export interface GeneratedMaze {
  cols: number;
  rows: number;
  /** 1 = tường, 0 = đường đi */
  cells: number[][];
  start: { x: number; y: number };
  exit: { x: number; y: number };
  stars: { x: number; y: number }[];
}

export function generateSolvableMaze(
  cols: number = 13,
  rows: number = 11,
  seed: number = Date.now()
): GeneratedMaze {
  const oddCols = cols % 2 === 0 ? cols + 1 : cols;
  const oddRows = rows % 2 === 0 ? rows + 1 : rows;
  const rng = seededRng(seed);
  const cells = Array.from({ length: oddRows }, () =>
    Array.from({ length: oddCols }, () => 1)
  );

  const stack: [number, number][] = [[1, 1]];
  cells[1][1] = 0;

  while (stack.length > 0) {
    const [cx, cy] = stack[stack.length - 1];
    const dirs: [number, number][] = [
      [2, 0],
      [-2, 0],
      [0, 2],
      [0, -2],
    ];
    // Shuffle directions
    for (let i = dirs.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [dirs[i], dirs[j]] = [dirs[j], dirs[i]];
    }
    let carved = false;
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (
        nx > 0 &&
        nx < oddCols - 1 &&
        ny > 0 &&
        ny < oddRows - 1 &&
        cells[ny][nx] === 1
      ) {
        cells[cy + dy / 2][cx + dx / 2] = 0;
        cells[ny][nx] = 0;
        stack.push([nx, ny]);
        carved = true;
        break;
      }
    }
    if (!carved) stack.pop();
  }

  const start = { x: 1, y: 1 };
  const exit = { x: oddCols - 2, y: oddRows - 2 };
  cells[exit.y][exit.x] = 0;

  // Chọn 3 ô đường đi bất kỳ (khác start & exit) đặt sao năng lượng
  const openSpots: { x: number; y: number }[] = [];
  for (let y = 1; y < oddRows - 1; y += 1) {
    for (let x = 1; x < oddCols - 1; x += 1) {
      if (
        cells[y][x] === 0 &&
        !(x === start.x && y === start.y) &&
        !(x === exit.x && y === exit.y)
      ) {
        openSpots.push({ x, y });
      }
    }
  }
  const stars: { x: number; y: number }[] = [];
  for (let k = 0; k < 3 && openSpots.length > 0; k += 1) {
    const pickIdx = Math.floor(rng() * openSpots.length);
    stars.push(openSpots.splice(pickIdx, 1)[0]);
  }

  return { cols: oddCols, rows: oddRows, cells, start, exit, stars };
}

// --- 4. Caro 5x5 (Connect 4) Smart AI ---
export type CaroCell = "" | "X" | "O";

export function findCaroWinner(
  board: CaroCell[],
  size: number = 5,
  winLen: number = 4
): { winner: "X" | "O"; line: number[] } | null {
  const dirs = [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const cell = board[r * size + c];
      if (!cell) continue;
      for (const [dr, dc] of dirs) {
        const line: number[] = [r * size + c];
        let ok = true;
        for (let k = 1; k < winLen; k += 1) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (
            nr < 0 ||
            nr >= size ||
            nc < 0 ||
            nc >= size ||
            board[nr * size + nc] !== cell
          ) {
            ok = false;
            break;
          }
          line.push(nr * size + nc);
        }
        if (ok) return { winner: cell, line };
      }
    }
  }
  return null;
}

export function findCaroAiMove(
  board: CaroCell[],
  size: number = 5,
  winLen: number = 4
): number {
  const empty: number[] = [];
  for (let i = 0; i < board.length; i += 1) {
    if (board[i] === "") empty.push(i);
  }
  if (empty.length === 0) return -1;

  // 1) Thắng ngay lập tức nếu có nước ăn
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = "O";
    if (findCaroWinner(copy, size, winLen)?.winner === "O") return idx;
  }

  // 2) Chặn ngay lập tức nếu người chơi sắp thắng lượt sau
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = "X";
    if (findCaroWinner(copy, size, winLen)?.winner === "X") return idx;
  }

  // 3) Chấm điểm vị trí chiến thuật (gần tâm + kề quân hiện có + chuỗi dài)
  const center = (size - 1) / 2;
  let bestIdx = empty[0];
  let bestScore = -1e9;
  const dirs = [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ];

  for (const idx of empty) {
    const r = Math.floor(idx / size);
    const c = idx % size;
    let score = 10 - (Math.abs(r - center) + Math.abs(c - center)) * 1.5;

    for (const [dr, dc] of dirs) {
      let ownStreak = 0;
      let oppStreak = 0;
      for (const step of [-2, -1, 1, 2]) {
        const nr = r + dr * step;
        const nc = c + dc * step;
        if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
        const v = board[nr * size + nc];
        if (v === "O") ownStreak += step === -1 || step === 1 ? 3 : 1;
        if (v === "X") oppStreak += step === -1 || step === 1 ? 2.6 : 0.9;
      }
      score += ownStreak * 2.2 + oppStreak * 1.9;
    }

    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  }
  return bestIdx;
}
