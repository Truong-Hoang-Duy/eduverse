// ======================== 1. LIVE SESSION LEADERBOARD (0 DB) ========================

export interface ArcadeScoreEntry {
  gameKey: string; // VD: "arcade:turbo_racer" hoặc "desk:snake"
  gameLabel: string;
  gameEmoji: string;
  userId: string;
  fullName: string;
  score: number;
  ts: number;
}

/** gameKey -> danh sách Top 5 người chơi điểm cao nhất trong phiên học hiện tại */
export type SessionLeaderboardMap = Record<string, ArcadeScoreEntry[]>;

export interface OverallChampionRow {
  userId: string;
  fullName: string;
  totalPoints: number;
  crownsCount: number;
  gamesPlayed: number;
}

export function upsertSessionScore(
  current: SessionLeaderboardMap,
  incoming: ArcadeScoreEntry
): {
  nextMap: SessionLeaderboardMap;
  improved: boolean;
  isNewTop1: boolean;
} {
  if (!Number.isFinite(incoming.score) || incoming.score <= 0) {
    return { nextMap: current, improved: false, isNewTop1: false };
  }
  const roundedScore = Math.floor(incoming.score);
  const list = current[incoming.gameKey] ?? [];
  const existing = list.find((e) => e.userId === incoming.userId);
  if (existing && existing.score >= roundedScore) {
    return { nextMap: current, improved: false, isNewTop1: false };
  }

  const prevTop1 = list[0];
  const filtered = list.filter((e) => e.userId !== incoming.userId);
  const updatedList = [
    ...filtered,
    { ...incoming, score: roundedScore },
  ]
    .sort((a, b) => b.score - a.score || a.ts - b.ts)
    .slice(0, 5);

  const nextTop1 = updatedList[0];
  const isNewTop1 =
    nextTop1?.userId === incoming.userId &&
    (!prevTop1 ||
      prevTop1.userId !== incoming.userId ||
      roundedScore > prevTop1.score);

  return {
    nextMap: {
      ...current,
      [incoming.gameKey]: updatedList,
    },
    improved: true,
    isNewTop1,
  };
}

export function computeOverallSessionChampions(
  map: SessionLeaderboardMap
): OverallChampionRow[] {
  const byUser = new Map<string, OverallChampionRow>();

  for (const entries of Object.values(map)) {
    entries.forEach((entry, idx) => {
      const prev = byUser.get(entry.userId) ?? {
        userId: entry.userId,
        fullName: entry.fullName,
        totalPoints: 0,
        crownsCount: 0,
        gamesPlayed: 0,
      };
      prev.fullName = entry.fullName;
      prev.totalPoints += entry.score;
      prev.gamesPlayed += 1;
      if (idx === 0) prev.crownsCount += 1;
      byUser.set(entry.userId, prev);
    });
  }

  return Array.from(byUser.values()).sort(
    (a, b) =>
      b.totalPoints - a.totalPoints ||
      b.crownsCount - a.crownsCount ||
      a.fullName.localeCompare(b.fullName, "vi")
  );
}

// ======================== 2. SONG ĐẤU 1v1 REALTIME (0 DB, THUẦN PC) ========================

export type PvpGameKind = "caro_7x7" | "typing_race" | "code_duel";

export interface PvpGameModeMeta {
  id: PvpGameKind;
  emoji: string;
  name: string;
  shortName: string;
  desc: string;
  accentHex: string;
}

export const PVP_GAME_MODES: PvpGameModeMeta[] = [
  {
    id: "caro_7x7",
    emoji: "❌",
    name: "Cờ Caro Chiến Thuật 7×7",
    shortName: "Cờ Caro 7×7",
    desc: "Đấu trí theo lượt trên bàn 7×7 — ai xếp đủ 4 quân liên tiếp trước thắng!",
    accentHex: "#E07A5F",
  },
  {
    id: "typing_race",
    emoji: "⌨️",
    name: "Đua Gõ Code Siêu Tốc 1v1",
    shortName: "Đua Gõ Code",
    desc: "Gõ bàn phím PC đua tốc độ 12 từ khóa lập trình — tên lửa ai về đích trước thắng!",
    accentHex: "#38BDF8",
  },
  {
    id: "code_duel",
    emoji: "⚡",
    name: "Đấu Trí Thuật Toán 5 Hiệp",
    shortName: "Đấu Trí Code",
    desc: "Bấm phím 1–4 trả lời nhanh 5 câu logic/code — đúng & nhanh hơn ăn điểm cao!",
    accentHex: "#10B981",
  },
];

export type PvpPacket =
  | {
      action: "invite";
      matchId: string;
      gameKind: PvpGameKind;
      seed: number;
      hostId: string;
      hostName: string;
      guestId: string;
      guestName: string;
    }
  | {
      action: "accept";
      matchId: string;
      gameKind: PvpGameKind;
      seed: number;
      hostId: string;
      hostName: string;
      guestId: string;
      guestName: string;
    }
  | {
      action: "decline";
      matchId: string;
      fromId: string;
      fromName: string;
      toId: string;
    }
  | {
      action: "caro_move";
      matchId: string;
      userId: string;
      cellIndex: number;
    }
  | {
      action: "typing_progress";
      matchId: string;
      userId: string;
      completedCount: number;
      wpm: number;
      finishedAtMs: number | null;
    }
  | {
      action: "duel_answer";
      matchId: string;
      userId: string;
      questionIndex: number;
      selectedOption: number;
      pointsEarned: number;
    }
  | {
      action: "rematch";
      matchId: string;
      gameKind: PvpGameKind;
      newSeed: number;
      fromId: string;
    }
  | {
      action: "leave";
      matchId: string;
      fromId: string;
      fromName: string;
    };

export type ArcadeScoreSyncPacket =
  | { action: "entry"; entry: ArcadeScoreEntry }
  | { action: "request_sync"; requesterId: string }
  | { action: "bulk_sync"; entries: ArcadeScoreEntry[] };

// --- Logic 1: Cờ Caro 7×7 (4 quân liên tiếp thắng) ---
export type CaroPvpMark = "" | "X" | "O";

export function checkCaroPvpWinner(
  board: CaroPvpMark[],
  size: number = 7,
  winLen: number = 4
): { winner: "X" | "O" | "draw" | null; line: number[] } {
  const dirs: [number, number][] = [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ];

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const mark = board[r * size + c];
      if (!mark) continue;
      for (const [dc, dr] of dirs) {
        const line = [r * size + c];
        for (let k = 1; k < winLen; k += 1) {
          const nc = c + dc * k;
          const nr = r + dr * k;
          if (nc < 0 || nr < 0 || nc >= size || nr >= size) break;
          if (board[nr * size + nc] !== mark) break;
          line.push(nr * size + nc);
        }
        if (line.length === winLen) {
          return { winner: mark, line };
        }
      }
    }
  }

  if (board.every((cell) => cell !== "")) {
    return { winner: "draw", line: [] };
  }
  return { winner: null, line: [] };
}

// --- Logic 2: Đua Gõ Code 1v1 (Sinh danh sách từ khóa giống hệt nhau theo seed) ---
const TYPING_POOL: string[] = [
  "function",
  "return",
  "for i in range(10):",
  "console.log()",
  "async await",
  "while True:",
  "import math",
  "display: flex;",
  "addEventListener",
  "const score = 100;",
  "if x >= 0:",
  "class Robot:",
  "git commit",
  "border-radius",
  "Array.map()",
  "try catch",
  "print(result)",
  "useState(0)",
  "SELECT * FROM",
  "boolean",
  "padding: 16px;",
  "def solve(n):",
];

function seededRng(seed: number): () => number {
  let s = seed >>> 0 || 9876543;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

export function generateTypingRaceWords(
  seed: number,
  count: number = 12
): string[] {
  const rng = seededRng(seed);
  const copy = [...TYPING_POOL];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy.slice(0, Math.min(count, copy.length));
}

// --- Logic 3: Đấu Trí Thuật Toán 5 Hiệp (Sinh bộ 5 câu hỏi nhanh theo seed) ---
export interface CodeDuelQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
}

const CODE_DUEL_BANK: CodeDuelQuestion[] = [
  {
    id: "q1",
    prompt: "Kết quả của `2 ** 4` trong Python là bao nhiêu?",
    options: ["8", "16", "6", "24"],
    correctIndex: 1,
  },
  {
    id: "q2",
    prompt: "Mảng `['A', 'B', 'C', 'D']` có phần tử chỉ số `[2]` là gì?",
    options: ["'B'", "'C'", "'D'", "'A'"],
    correctIndex: 1,
  },
  {
    id: "q3",
    prompt: "Số nhị phân `1010` đổi sang hệ thập phân bằng bao nhiêu?",
    options: ["8", "10", "12", "6"],
    correctIndex: 1,
  },
  {
    id: "q4",
    prompt: "Vòng lặp `for i in range(1, 5):` chạy tất cả mấy lần?",
    options: ["5 lần", "4 lần", "3 lần", "6 lần"],
    correctIndex: 1,
  },
  {
    id: "q5",
    prompt: "Biểu thức `17 % 5` (chia lấy dư) bằng bao nhiêu?",
    options: ["3", "2", "1", "4"],
    correctIndex: 1,
  },
  {
    id: "q6",
    prompt: "Thẻ HTML nào dùng để tạo một nút bấm tương tác?",
    options: ["<div>", "<input-btn>", "<button>", "<span>"],
    correctIndex: 2,
  },
  {
    id: "q7",
    prompt: "Trong CSS, thuộc tính nào đổi màu chữ của văn bản?",
    options: ["font-color", "text-style", "background", "color"],
    correctIndex: 3,
  },
  {
    id: "q8",
    prompt: "Kết quả của `len('CodeLuma')` trong Python là?",
    options: ["7", "8", "9", "6"],
    correctIndex: 1,
  },
  {
    id: "q9",
    prompt: "Biểu thức logic `True and (not False)` cho kết quả gì?",
    options: ["True", "False", "None", "Error"],
    correctIndex: 0,
  },
  {
    id: "q10",
    prompt: "Độ phức tạp của thuật toán Tìm kiếm nhị phân (Binary Search) là?",
    options: ["O(n²)", "O(n)", "O(log n)", "O(2ⁿ)"],
    correctIndex: 2,
  },
];

export function generateCodeDuelQuestions(
  seed: number,
  count: number = 5
): CodeDuelQuestion[] {
  const rng = seededRng(seed);
  const copy = [...CODE_DUEL_BANK];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy.slice(0, Math.min(count, copy.length));
}
