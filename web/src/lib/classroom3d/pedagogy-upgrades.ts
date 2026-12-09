import type { CourseTrackKey } from "@/lib/course-theme";

import type {
  ClassroomProjectItem,
  ClassroomSessionTopic,
  GlassBridgeGameState,
  GlassBridgeRow,
  QuizQuestion,
  ServerRackTask,
  ServerRescueGameState,
} from "./types";

// ============================================================================
// 4. CODE-TO-WORLD LIVE SANDBOX: VIẾT CODE PYTHON ĐIỀU KHIỂN DRONE 3D NGOÀI PHỐ
// ============================================================================

export interface DroneWaypoint3D {
  x: number;
  y: number;
  z: number;
  firework?: boolean;
}

export interface CodedDroneShow {
  ownerId: string;
  ownerName: string;
  originX: number;
  originZ: number;
  trailColor: string;
  bannerText: string | null;
  waypoints: DroneWaypoint3D[];
  petDance: boolean;
  startedAt: number;
}

const NAMED_DRONE_COLORS: Record<string, string> = {
  cyan: "#22D3EE",
  blue: "#38BDF8",
  gold: "#FACC15",
  yellow: "#FDE047",
  pink: "#F472B6",
  rose: "#FB7185",
  lime: "#4ADE80",
  green: "#10B981",
  orange: "#FB923C",
  purple: "#C084FC",
  red: "#F87171",
  white: "#F8FAFC",
};

export function createStarterDronePyCode(
  studentName: string,
  classCode: string
): string {
  const safeName = studentName.replace(/["'<>]/g, "");
  return `# 🚁 LẬP TRÌNH ĐIỀU KHIỂN DRONE 3D NGOÀI BẦU TRỜI THÀNH PHỐ!
# Bấm nút "🚁 Bay Drone Ngoài Phố 3D" để cả lớp cùng ngước nhìn trình diễn ánh sáng!

drone.takeoff()
drone.color("cyan")
drone.say("Drone của ${safeName} · ${classCode}")

# Vẽ ngôi sao 5 cánh phát sáng trên bầu trời bằng vòng lặp for:
for i in range(5):
    drone.forward(6)
    drone.turn(144)

drone.up(2)
drone.color("gold")
drone.pattern("heart")
drone.firework()
pet.dance()
`;
}

/**
 * Mở rộng nhanh vòng lặp `for _ in range(N):` (1 cấp, an toàn chống treo) để học viên
 * dùng vòng lặp Python điều khiển quỹ đạo Drone 3D thật trên bầu trời!
 */
function expandSimplePythonDroneLoops(code: string): string[] {
  const rawLines = code.split(/\r?\n/);
  const expanded: string[] = [];
  let i = 0;

  while (i < rawLines.length && expanded.length < 180) {
    const line = rawLines[i];
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      i += 1;
      continue;
    }

    const forMatch = trimmed.match(
      /^for\s+[a-zA-Z_]\w*\s+in\s+range\(\s*(\d+)(?:\s*,\s*(\d+))?\s*\)\s*:/
    );
    if (forMatch) {
      const a = Number(forMatch[1]);
      const b = forMatch[2] !== undefined ? Number(forMatch[2]) : null;
      const count = Math.max(0, Math.min(24, b !== null ? b - a : a));
      const baseIndent = line.match(/^\s*/)?.[0].length ?? 0;
      const body: string[] = [];
      let j = i + 1;
      while (j < rawLines.length) {
        const nextRaw = rawLines[j];
        const nextTrim = nextRaw.trim();
        if (!nextTrim || nextTrim.startsWith("#")) {
          j += 1;
          continue;
        }
        const indent = nextRaw.match(/^\s*/)?.[0].length ?? 0;
        if (indent <= baseIndent) break;
        body.push(nextTrim);
        j += 1;
      }
      for (let rep = 0; rep < count && expanded.length < 180; rep += 1) {
        for (const bLine of body) {
          expanded.push(bLine);
        }
      }
      i = j;
      continue;
    }

    expanded.push(trimmed);
    i += 1;
  }

  return expanded;
}

/**
 * Phân tích mã Python/JS của học viên thành quỹ đạo bay 3D tương đối (dx, y, dz) quanh vị trí đứng!
 */
export function parseCodedDroneFlightPlan(code: string): {
  hasDroneCommands: boolean;
  trailColor: string;
  bannerText: string | null;
  waypoints: DroneWaypoint3D[];
  petDance: boolean;
  commandCount: number;
} {
  const lines = expandSimplePythonDroneLoops(code);
  let x = 0;
  let y = 3.4;
  let z = 0;
  let yawRad = 0;
  let trailColor = "#22D3EE";
  let bannerText: string | null = null;
  let petDance = false;
  let commandCount = 0;

  const waypoints: DroneWaypoint3D[] = [{ x: 0, y: 1.4, z: 0 }];

  const pushPoint = (nx: number, ny: number, nz: number, firework?: boolean) => {
    x = Math.max(-24, Math.min(24, nx));
    y = Math.max(2.0, Math.min(16.0, ny));
    z = Math.max(-24, Math.min(24, nz));
    waypoints.push({
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      z: Number(z.toFixed(2)),
      firework,
    });
  };

  for (const stmt of lines) {
    if (waypoints.length >= 96) break;

    if (/^pet\.dance\s*\(/.test(stmt)) {
      petDance = true;
      commandCount += 1;
      continue;
    }

    if (/^drone\.takeoff\s*\(/.test(stmt)) {
      commandCount += 1;
      pushPoint(x, Math.max(y, 4.2), z);
      continue;
    }

    const moveMatch = stmt.match(
      /^drone\.(forward|backward|right|left|up|down)\s*\(\s*(-?\d+(?:\.\d+)?)\s*\)/
    );
    if (moveMatch) {
      commandCount += 1;
      const dir = moveMatch[1];
      const dist = Math.max(-14, Math.min(14, Number(moveMatch[2]) || 4));
      if (dir === "forward") {
        pushPoint(x + Math.sin(yawRad) * dist, y, z + Math.cos(yawRad) * dist);
      } else if (dir === "backward") {
        pushPoint(x - Math.sin(yawRad) * dist, y, z - Math.cos(yawRad) * dist);
      } else if (dir === "right") {
        pushPoint(x + Math.cos(yawRad) * dist, y, z - Math.sin(yawRad) * dist);
      } else if (dir === "left") {
        pushPoint(x - Math.cos(yawRad) * dist, y, z + Math.sin(yawRad) * dist);
      } else if (dir === "up") {
        pushPoint(x, y + dist, z);
      } else if (dir === "down") {
        pushPoint(x, y - dist, z);
      }
      continue;
    }

    const turnMatch = stmt.match(
      /^drone\.(turn|spin)\s*\(\s*(-?\d+(?:\.\d+)?)\s*\)/
    );
    if (turnMatch) {
      commandCount += 1;
      const val = Number(turnMatch[2]) || 90;
      const deg = turnMatch[1] === "spin" ? val * 360 : val;
      yawRad += (deg * Math.PI) / 180;
      continue;
    }

    const colorMatch = stmt.match(
      /^drone\.color\s*\(\s*["']([^"']+)["']\s*\)/
    );
    if (colorMatch) {
      commandCount += 1;
      const raw = colorMatch[1].trim().toLowerCase();
      if (/^#[0-9a-f]{6}$/i.test(raw)) {
        trailColor = raw;
      } else if (NAMED_DRONE_COLORS[raw]) {
        trailColor = NAMED_DRONE_COLORS[raw];
      }
      continue;
    }

    const sayMatch = stmt.match(/^drone\.say\s*\(\s*["']([^"']+)["']\s*\)/);
    if (sayMatch) {
      commandCount += 1;
      bannerText = sayMatch[1].trim().slice(0, 42);
      continue;
    }

    if (/^drone\.firework\s*\(/.test(stmt)) {
      commandCount += 1;
      pushPoint(x, y + 0.6, z, true);
      continue;
    }

    const patternMatch = stmt.match(
      /^drone\.pattern\s*\(\s*["'](star|heart|spiral|square)["']\s*\)/
    );
    if (patternMatch) {
      commandCount += 1;
      const pat = patternMatch[1];
      if (pat === "star") {
        for (let k = 0; k < 6; k += 1) {
          const ang = (k * 4 * Math.PI) / 5;
          pushPoint(Math.cos(ang) * 4.2, y + 0.4, Math.sin(ang) * 4.2);
        }
      } else if (pat === "heart") {
        for (let k = 0; k <= 16; k += 1) {
          const t = (k / 16) * Math.PI * 2;
          const hx = 0.24 * 16 * Math.pow(Math.sin(t), 3);
          const hy =
            y +
            1.6 +
            0.18 *
              (13 * Math.cos(t) -
                5 * Math.cos(2 * t) -
                2 * Math.cos(3 * t) -
                Math.cos(4 * t));
          pushPoint(hx, hy, z);
        }
      } else if (pat === "spiral") {
        for (let k = 0; k <= 16; k += 1) {
          const ang = k * 0.65;
          const r = 1.2 + k * 0.22;
          pushPoint(Math.cos(ang) * r, 3.2 + k * 0.32, Math.sin(ang) * r);
        }
      } else if (pat === "square") {
        pushPoint(4, y, 4);
        pushPoint(-4, y, 4);
        pushPoint(-4, y, -4);
        pushPoint(4, y, -4);
        pushPoint(4, y, 4);
      }
    }
  }

  if (commandCount > 0 && waypoints.length < 3) {
    pushPoint(0, 5.2, 3.5);
    pushPoint(3.5, 5.8, 0, true);
    pushPoint(0, 4.5, -3.5);
  }

  return {
    hasDroneCommands: commandCount > 0,
    trailColor,
    bannerText,
    waypoints,
    petDance,
    commandCount,
  };
}

// ============================================================================
// 5. GIAN TRIỂN LÃM "CHƠI THỬ LIVE" & LỄ TRAO GIẢI OSCAR DEMO DAY
// ============================================================================

export type ExpoOscarCategory = "creative" | "ui_ux" | "algorithm";

export const EXPO_OSCAR_CATEGORIES: {
  id: ExpoOscarCategory;
  emoji: string;
  label: string;
  shortLabel: string;
  accentHex: string;
}[] = [
  {
    id: "creative",
    emoji: "🏆",
    label: "Ý Tưởng Sáng Tạo Đột Phá",
    shortLabel: "Sáng tạo",
    accentHex: "#F59E0B",
  },
  {
    id: "ui_ux",
    emoji: "🎨",
    label: "Giao Diện & Mỹ Thuật Cuốn Hút",
    shortLabel: "Giao diện",
    accentHex: "#EC4899",
  },
  {
    id: "algorithm",
    emoji: "🧠",
    label: "Logic & Thuật Toán Thông Minh",
    shortLabel: "Thuật toán",
    accentHex: "#22D3EE",
  },
];

/** voterId -> { creative?: projectId, ui_ux?: projectId, algorithm?: projectId } */
export type ExpoOscarVoteMap = Record<
  string,
  Partial<Record<ExpoOscarCategory, string>>
>;

/**
 * Chuẩn hóa `demoUrl` thành URL an toàn có thể nhúng `<iframe sandbox>` ngay tại quầy Triển lãm!
 * Tự động chuyển link Scratch `scratch.mit.edu/projects/123` -> `.../123/embed`.
 */
export function resolveEmbeddableDemoUrl(
  rawUrl: string | null | undefined
): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }
  // Scratch project auto-embed
  const scratchMatch = parsed.pathname.match(/^\/projects\/(\d+)\/?$/);
  if (parsed.hostname.endsWith("scratch.mit.edu") && scratchMatch) {
    return `https://scratch.mit.edu/projects/${scratchMatch[1]}/embed`;
  }
  // Chặn nhúng trực tiếp trang repo GitHub/Google Drive không hỗ trợ X-Frame-Options
  if (
    parsed.hostname === "github.com" ||
    parsed.hostname === "drive.google.com"
  ) {
    return null;
  }
  return parsed.toString();
}

export function applyExpoOscarVote(
  votes: ExpoOscarVoteMap,
  voterId: string,
  projectId: string,
  category: ExpoOscarCategory
): ExpoOscarVoteMap {
  const prevForVoter = votes[voterId] ?? {};
  const nextChoice =
    prevForVoter[category] === projectId ? undefined : projectId;
  return {
    ...votes,
    [voterId]: {
      ...prevForVoter,
      [category]: nextChoice,
    },
  };
}

export function countProjectOscarVotes(
  votes: ExpoOscarVoteMap,
  projectId: string
): Record<ExpoOscarCategory, number> & { total: number } {
  const counts = { creative: 0, ui_ux: 0, algorithm: 0, total: 0 };
  for (const voterChoices of Object.values(votes)) {
    for (const cat of ["creative", "ui_ux", "algorithm"] as ExpoOscarCategory[]) {
      if (voterChoices[cat] === projectId) {
        counts[cat] += 1;
        counts.total += 1;
      }
    }
  }
  return counts;
}

export function computeExpoOscarStandings(
  projects: ClassroomProjectItem[],
  votes: ExpoOscarVoteMap
): {
  podiumTop3: {
    project: ClassroomProjectItem;
    totalVotes: number;
    counts: Record<ExpoOscarCategory, number>;
  }[];
  categoryWinners: Record<
    ExpoOscarCategory,
    { project: ClassroomProjectItem; votes: number } | null
  >;
} {
  const scored = projects.map((project) => {
    const c = countProjectOscarVotes(votes, project.id);
    return {
      project,
      totalVotes: c.total,
      counts: {
        creative: c.creative,
        ui_ux: c.ui_ux,
        algorithm: c.algorithm,
      },
    };
  });

  scored.sort(
    (a, b) =>
      b.totalVotes - a.totalVotes ||
      b.project.comments.length - a.project.comments.length
  );

  const categoryWinners: Record<
    ExpoOscarCategory,
    { project: ClassroomProjectItem; votes: number } | null
  > = {
    creative: null,
    ui_ux: null,
    algorithm: null,
  };

  for (const cat of ["creative", "ui_ux", "algorithm"] as ExpoOscarCategory[]) {
    const best = [...scored].sort(
      (a, b) => b.counts[cat] - a.counts[cat]
    )[0];
    if (best && best.counts[cat] > 0) {
      categoryWinners[cat] = {
        project: best.project,
        votes: best.counts[cat],
      };
    }
  }

  return {
    podiumTop3: scored.slice(0, 3),
    categoryWinners,
  };
}

// ============================================================================
// 6. HAI MINI-GAME ĐẤU TRƯỜNG MỚI: CẦU KÍNH THUẬT TOÁN & GIẢI CỨU TRẠM SERVER
// ============================================================================

const GLASS_BRIDGE_BANK: Record<
  CourseTrackKey,
  { prompt: string; truthy: string; falsy: string }[]
> = {
  scratch: [
    { prompt: "Khối chạy khi bấm Cờ Xanh?", truthy: "Khi bấm 🏳️", falsy: "Dừng tất cả" },
    { prompt: "Tọa độ tâm sân khấu Scratch?", truthy: "(x:0, y:0)", falsy: "(x:100, y:100)" },
    { prompt: "Lặp 4 lần đi 10 bước = ?", truthy: "40 bước", falsy: "14 bước" },
    { prompt: "Đi lên trên đổi trục nào?", truthy: "Tăng Y (+)", falsy: "Giảm X (-)" },
    { prompt: " Phát tin nhắn tới nhân vật khác?", truthy: "Phát tin (Broadcast)", falsy: "Đổi trang phục" },
    { prompt: "10 chia lấy dư cho 3 = ?", truthy: "Dư 1", falsy: "Dư 3" },
  ],
  game: [
    { prompt: "Sự kiện chạy mỗi khung hình?", truthy: "Step Event", falsy: "Create Event" },
    { prompt: "60 FPS nghĩa là 1 giây có?", truthy: "60 khung hình", falsy: "6 khung hình" },
    { prompt: "Nhân vật chạm đất kiểm tra gì?", truthy: "Collision", falsy: "Sound Pitch" },
    { prompt: "Máu HP = 0 thì xảy ra gì?", truthy: "Game Over", falsy: "Level Up" },
    { prompt: "Tăng tốc rơi tự do dùng gì?", truthy: "Gravity", falsy: "Friction = 99" },
    { prompt: "Vận tốc ngang sang phải?", truthy: "hspeed > 0", falsy: "hspeed < 0" },
  ],
  app: [
    { prompt: "Kết quả của len([10, 20, 30])?", truthy: "3", falsy: "30" },
    { prompt: "Kết quả của 2 ** 3 trong Python?", truthy: "8", falsy: "6" },
    { prompt: "Chỉ số đầu tiên của list Python?", truthy: "list[0]", falsy: "list[1]" },
    { prompt: "7 % 2 trong Python bằng mấy?", truthy: "1", falsy: "3.5" },
    { prompt: "Kiểu dữ liệu của True?", truthy: "bool", falsy: "str" },
    { prompt: "Hàm nhập chuỗi từ bàn phím?", truthy: "input()", falsy: "scanf()" },
  ],
  web: [
    { prompt: "Thẻ tạo liên kết bấm được?", truthy: "<a href>", falsy: "<link src>" },
    { prompt: "CSS xếp ngang linh hoạt nhất?", truthy: "display: flex", falsy: "float: center" },
    { prompt: "Chọn phần tử theo id='hero'?", truthy: "#hero", falsy: ".hero" },
    { prompt: "So sánh nghiêm ngặt trong JS?", truthy: "===", falsy: "=" },
    { prompt: "[1, 2, 3].length bằng mấy?", truthy: "3", falsy: "2" },
    { prompt: "Thẻ HTML tiêu đề lớn nhất?", truthy: "<h1>", falsy: "<h6>" },
  ],
  cs: [
    { prompt: "Tìm kiếm nhị phân có độ phức tạp?", truthy: "O(log n)", falsy: "O(n²)" },
    { prompt: "Cấu trúc Ngăn xếp (Stack) theo luật?", truthy: "LIFO", falsy: "FIFO" },
    { prompt: "Cấu trúc Hàng đợi (Queue) theo luật?", truthy: "FIFO", falsy: "LIFO" },
    { prompt: "Mảng đã sắp xếp tra nhanh bằng?", truthy: "Binary Search", falsy: "Bubble Sort" },
    { prompt: "Số nhị phân 1010 đổi sang hệ 10?", truthy: "10", falsy: "12" },
    { prompt: "Đệ quy thiếu điều kiện dừng gây?", truthy: "Stack Overflow", falsy: "Syntax Error" },
  ],
  other: [
    { prompt: "Kết quả của len([10, 20, 30])?", truthy: "3", falsy: "30" },
    { prompt: "Số nhị phân 1010 đổi sang hệ 10?", truthy: "10", falsy: "12" },
    { prompt: "60 FPS nghĩa là 1 giây có?", truthy: "60 khung hình", falsy: "6 khung hình" },
    { prompt: "CSS xếp ngang linh hoạt nhất?", truthy: "display: flex", falsy: "float: center" },
    { prompt: "Cấu trúc Hàng đợi (Queue) theo luật?", truthy: "FIFO", falsy: "LIFO" },
    { prompt: "7 % 2 lấy phần dư bằng mấy?", truthy: "1", falsy: "3.5" },
  ],
};

export const GLASS_BRIDGE_LAYOUT = {
  leftX: -2.05,
  rightX: 2.05,
  panelWidth: 2.7,
  panelDepth: 1.85,
  startZ: 9.8,
  goalZ: -9.6,
  rowZs: [6.8, 4.1, 1.4, -1.3, -4.0, -6.7],
};

export function createGlassBridgeState(
  trackKey: CourseTrackKey = "app",
  now: number = Date.now()
): GlassBridgeGameState {
  const bank = GLASS_BRIDGE_BANK[trackKey] ?? GLASS_BRIDGE_BANK.app;
  const rows: GlassBridgeRow[] = GLASS_BRIDGE_LAYOUT.rowZs.map((z, idx) => {
    const item = bank[idx % bank.length];
    const safeLeft = (now + idx * 37) % 2 === 0;
    return {
      rowIndex: idx,
      z,
      prompt: item.prompt,
      leftLabel: safeLeft ? item.truthy : item.falsy,
      rightLabel: safeLeft ? item.falsy : item.truthy,
      safeSide: safeLeft ? "left" : "right",
      brokenSide: null,
      revealedSafe: false,
    };
  });

  return {
    kind: "glass_bridge",
    status: "active",
    endsAt: now + 75_000,
    rows,
    finishers: [],
    fallsByUser: {},
  };
}

export function detectGlassBridgeStep(
  playerPos: { x: number; y: number; z: number },
  game: GlassBridgeGameState
):
  | { kind: "panel"; rowIndex: number; side: "left" | "right"; isSafe: boolean }
  | { kind: "goal" }
  | null {
  if (game.status !== "active") return null;
  if (playerPos.y > 0.65) return null;

  if (
    playerPos.z <= GLASS_BRIDGE_LAYOUT.goalZ + 1.55 &&
    Math.abs(playerPos.x) <= 4.4
  ) {
    return { kind: "goal" };
  }

  for (const row of game.rows) {
    if (Math.abs(playerPos.z - row.z) <= GLASS_BRIDGE_LAYOUT.panelDepth * 0.52) {
      if (
        Math.abs(playerPos.x - GLASS_BRIDGE_LAYOUT.leftX) <=
        GLASS_BRIDGE_LAYOUT.panelWidth * 0.5
      ) {
        return {
          kind: "panel",
          rowIndex: row.rowIndex,
          side: "left",
          isSafe: row.safeSide === "left",
        };
      }
      if (
        Math.abs(playerPos.x - GLASS_BRIDGE_LAYOUT.rightX) <=
        GLASS_BRIDGE_LAYOUT.panelWidth * 0.5
      ) {
        return {
          kind: "panel",
          rowIndex: row.rowIndex,
          side: "right",
          isSafe: row.safeSide === "right",
        };
      }
    }
  }
  return null;
}

export function applyGlassBridgeEvent(
  game: GlassBridgeGameState,
  event: {
    rowIndex: number;
    side: "left" | "right";
    userId: string;
    fullName: string;
    reachedGoal?: boolean;
  },
  now: number = Date.now()
): GlassBridgeGameState {
  if (game.status !== "active") return game;

  if (event.reachedGoal) {
    if (game.finishers.some((f) => f.userId === event.userId)) {
      return game;
    }
    return {
      ...game,
      finishers: [
        ...game.finishers,
        { userId: event.userId, name: event.fullName, finishedAt: now },
      ],
    };
  }

  const targetRow = game.rows[event.rowIndex];
  if (!targetRow) return game;

  const isSafe = targetRow.safeSide === event.side;
  const rows = game.rows.map((r) => {
    if (r.rowIndex !== event.rowIndex) return r;
    return isSafe
      ? { ...r, revealedSafe: true }
      : { ...r, brokenSide: event.side, revealedSafe: true };
  });

  const fallsByUser = isSafe
    ? game.fallsByUser
    : {
        ...game.fallsByUser,
        [event.userId]: (game.fallsByUser[event.userId] ?? 0) + 1,
      };

  return {
    ...game,
    rows,
    fallsByUser,
  };
}

const SERVER_BUG_CARDS: {
  bugPrompt: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
}[] = [
  {
    bugPrompt: "🔥 Lỗi vòng lặp `while True:` ngốn 100% CPU!",
    options: ["Thêm điều kiện `break` dừng chuẩn", "Xóa hết biến", "Tăng RAM vô hạn"],
    correctIndex: 0,
  },
  {
    bugPrompt: "🔥 API trả lỗi `500 TypeError: undefined is not a function`!",
    options: ["Tắt màn hình", "Kiểm tra null/kiểu trước khi gọi hàm", "Đổi màu CSS"],
    correctIndex: 1,
  },
  {
    bugPrompt: "🔥 Database bị nghẽn do gọi 1.000 query lẻ trong vòng `for`!",
    options: ["Gộp truy vấn hàng loạt (`IN` / `Promise.all`)", "Thêm lệnh `sleep(10)`", "Xóa bảng"],
    correctIndex: 0,
  },
  {
    bugPrompt: "🔥 Lộ khóa bí mật `API_KEY` trực tiếp ngoài code Frontend!",
    options: ["Đổi tên biến ngắn hơn", "Chuyển sang biến môi trường Server `.env`", "In ra `console.log`"],
    correctIndex: 1,
  },
  {
    bugPrompt: "🔥 Mảng 5 phần tử bị truy cập `arr[5]` gây lỗi Out-of-Bounds!",
    options: ["Dùng `arr[10]`", "Sửa biên vòng lặp thành `< arr.length`", "Bỏ mảng"],
    correctIndex: 1,
  },
  {
    bugPrompt: "🔥 Trang web trắng xóa vì quên bắt lỗi `try / catch` khi mạng rớt!",
    options: ["Bọc `try / catch` kèm thông báo fallback êm", "Xóa nút bấm", "Chặn Wi-Fi"],
    correctIndex: 0,
  },
];

export function createServerRescueState(
  playerCount: number = 4,
  now: number = Date.now()
): ServerRescueGameState {
  const targetPatches = Math.max(6, Math.min(14, playerCount * 2 + 4));
  const coords: [string, string, number, number][] = [
    ["rack-alpha", "Máy Chủ AI Alpha", -6.8, -5.6],
    ["rack-beta", "Máy Chủ Database Beta", 6.8, -5.6],
    ["rack-gamma", "Máy Chủ Realtime Gamma", -6.8, 5.6],
    ["rack-delta", "Máy Chủ Gateway Delta", 6.8, 5.6],
  ];

  const racks: ServerRackTask[] = coords.map(([id, label, x, z], idx) => {
    const card = SERVER_BUG_CARDS[idx % SERVER_BUG_CARDS.length];
    return {
      id,
      label,
      x,
      z,
      overheating: idx < 2,
      heat: idx < 2 ? 48 : 18,
      bugPrompt: card.bugPrompt,
      options: card.options,
      correctIndex: card.correctIndex,
    };
  });

  return {
    kind: "server_rescue",
    status: "active",
    endsAt: now + 75_000,
    coreHeat: 28,
    patchedCount: 0,
    targetPatches,
    racks,
    fixesByUser: {},
  };
}

export function applyServerRackPatch(
  game: ServerRescueGameState,
  rackId: string,
  userId: string,
  fullName: string,
  coolOnly: boolean = false
): ServerRescueGameState {
  if (game.status !== "active") return game;

  let patchedCount = game.patchedCount;
  const racks = game.racks.map((rack, idx) => {
    if (rack.id !== rackId) return rack;
    if (coolOnly) {
      return {
        ...rack,
        heat: Math.max(10, rack.heat - 18),
      };
    }
    patchedCount += 1;
    const nextCard =
      SERVER_BUG_CARDS[(patchedCount + idx) % SERVER_BUG_CARDS.length];
    return {
      ...rack,
      overheating: false,
      heat: 12,
      bugPrompt: nextCard.bugPrompt,
      options: nextCard.options,
      correctIndex: nextCard.correctIndex,
    };
  });

  // Luôn bật ít nhất 2 tủ server khác cần cứu để cả lớp luôn có việc chạy đi sửa!
  const burningCount = racks.filter((r) => r.overheating).length;
  if (burningCount < 2) {
    const candidateIdx = (patchedCount + 1) % racks.length;
    racks[candidateIdx] = {
      ...racks[candidateIdx],
      overheating: true,
      heat: Math.max(45, racks[candidateIdx].heat),
    };
  }

  const prevFix = game.fixesByUser[userId] ?? { name: fullName, count: 0 };
  const fixesByUser = coolOnly
    ? game.fixesByUser
    : {
        ...game.fixesByUser,
        [userId]: { name: fullName, count: prevFix.count + 1 },
      };

  const nextCoreHeat = Math.max(
    8,
    game.coreHeat - (coolOnly ? 4 : 12)
  );
  const victory = patchedCount >= game.targetPatches;

  return {
    ...game,
    status: victory ? "victory" : game.status,
    coreHeat: nextCoreHeat,
    patchedCount,
    racks,
    fixesByUser,
  };
}

// ============================================================================
// 7. SỰ KIỆN "THẢ 10 QUÁI VẬT BUG BÀI HỌC HÔM NAY" & SỔ BÁCH KHOA BUGDEX
// ============================================================================

export interface CityBugMonster {
  id: string;
  name: string;
  species: string;
  districtLabel: string;
  x: number;
  z: number;
  accentHex: string;
  question: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  caughtByName: string | null;
}

export interface CityBugHuntState {
  sessionTitle: string;
  bugs: CityBugMonster[];
}

export const BUGDEX_SPECIES_CATALOG: {
  species: string;
  name: string;
  emoji: string;
  districtLabel: string;
  x: number;
  z: number;
  accentHex: string;
  lore: string;
}[] = [
  {
    species: "syntax_spider",
    name: "Nhện Syntax-Error",
    emoji: "🕷️",
    districtLabel: "Quảng Trường Đài Phun Nước",
    x: 6.5,
    z: 6.2,
    accentHex: "#F43F5E",
    lore: "Chuyên ăn cắp dấu ngoặc đóng và dấu hai chấm cuối dòng lệnh!",
  },
  {
    species: "loop_slime",
    name: "Slime Vòng Lặp Vô Tận",
    emoji: "🟢",
    districtLabel: "Công Viên Hồ Cá Koi",
    x: -28.5,
    z: 24.5,
    accentHex: "#22C55E",
    lore: "Phân đôi không ngừng nghỉ nếu lập trình viên quên cập nhật biến đếm.",
  },
  {
    species: "null_ghost",
    name: "Bóng Ma Null-Pointer",
    emoji: "👻",
    districtLabel: "Cửa Tòa Học Viện",
    x: -20.0,
    z: -5.8,
    accentHex: "#A855F7",
    lore: "Ẩn mình trong các biến rỗng chưa được khởi tạo giá trị.",
  },
  {
    species: "index_crab",
    name: "Cua Lệch Chỉ Số Off-By-One",
    emoji: "🦀",
    districtLabel: "Vịnh Bãi Tắm Cát Vàng",
    x: -4.0,
    z: 64.5,
    accentHex: "#FB923C",
    lore: "Luôn bò lố thêm 1 bước ra ngoài biên độ dài của mảng!",
  },
  {
    species: "css_jelly",
    name: "Sứa Tràn Khung Overflow",
    emoji: "🪼",
    districtLabel: "Hồ Bơi Resort Bờ Biển",
    x: 34.0,
    z: 22.0,
    accentHex: "#06B6D4",
    lore: "Phình to đẩy lệch mọi bố cục giao diện trên màn hình nhỏ.",
  },
  {
    species: "type_scorpion",
    name: "Bọ Cạp Cộng Nhầm Chuỗi",
    emoji: "🦂",
    districtLabel: "Phố Game Cyber Arcade",
    x: 18.0,
    z: -11.5,
    accentHex: "#EAB308",
    lore: "Biến phép cộng `1 + '1'` thành `'11'` làm sai lệch bảng điểm!",
  },
  {
    species: "async_bat",
    name: "Dơi Đua Luồng Async-Await",
    emoji: "🦇",
    districtLabel: "Đài Thiên Văn Vũ Trụ",
    x: 56.0,
    z: -48.0,
    accentHex: "#6366F1",
    lore: "Bay về đích bất ngờ trước khi dữ liệu kịp tải xong.",
  },
  {
    species: "return_frog",
    name: "Ếch Quên Lệnh Return",
    emoji: "🐸",
    districtLabel: "Quán Cafe Góc Phố",
    x: 38.0,
    z: -4.5,
    accentHex: "#10B981",
    lore: "Tính toán rất chăm chỉ nhưng luôn trả về `None` / `undefined`!",
  },
  {
    species: "stack_dragon",
    name: "Rồng Đệ Quy Tràn Bộ Nhớ",
    emoji: "🐉",
    districtLabel: "Khu Liên Hợp Thể Thao",
    x: -58.0,
    z: -16.0,
    accentHex: "#EC4899",
    lore: "Tự gọi chính mình hàng vạn lần khi thiếu Base Case.",
  },
  {
    species: "env_bot",
    name: "Robot Rò Rỉ Biến Toàn Cục",
    emoji: "🤖",
    districtLabel: "Ngọn Hải Đăng Bờ Đông",
    x: 78.0,
    z: -56.0,
    accentHex: "#38BDF8",
    lore: "Ghi đè biến trùng tên khiến cả chương trình đổi trạng thái bí ẩn.",
  },
];

export function buildLessonBugHuntFromQuestions(
  sessionTitle: string,
  trackKey: CourseTrackKey,
  aiQuestions?: QuizQuestion[]
): CityBugHuntState {
  const defaultQuestions: {
    q: string;
    opts: [string, string, string];
    ans: 0 | 1 | 2;
  }[] = [
    {
      q: "Để tránh lỗi SyntaxError, điều gì quan trọng nhất khi viết khối lệnh?",
      opts: ["Đóng đủ cặp ngoặc & đúng thụt lề", "Viết chữ IN HOA hết", "Bỏ hết dấu cách"],
      ans: 0,
    },
    {
      q: "Cách diệt triệt để Slime Vòng Lặp Vô Tận (`Infinite Loop`)?",
      opts: ["Đảm bảo điều kiện dừng sẽ đạt tới", "Nhân đôi vòng lặp", "Đổi màu nền IDE"],
      ans: 0,
    },
    {
      q: "Trước khi đọc thuộc tính của một biến có thể rỗng (`null`/`None`), ta nên?",
      opts: ["Kiểm tra `if x is not None` / `if (x)`", "Xóa biến đó đi", "Cộng thêm 100"],
      ans: 0,
    },
    {
      q: "Mảng có `n` phần tử thì chỉ số hợp lệ cuối cùng là?",
      opts: ["n + 1", "n - 1", "n * 2"],
      ans: 1,
    },
    {
      q: "Khi giao diện bị tràn khung ngang trên màn hình hẹp, ta khắc phục bằng?",
      opts: ["Dùng `max-width: 100%` / `flex-wrap`", "Đặt chiều rộng cứng `5000px`", "Ẩn hết chữ"],
      ans: 0,
    },
    {
      q: "Muốn cộng hai số nhập từ ô input dạng chữ `'15'` và `'5'` ra `20`, cần?",
      opts: ["Ép kiểu sang số (`int()` / `Number()`)", "Ghép chuỗi trực tiếp", "Nhân với chuỗi rỗng"],
      ans: 0,
    },
    {
      q: "Khi gọi API bất đồng bộ lấy dữ liệu từ server, ta cần từ khóa nào?",
      opts: ["`await` (hoặc `.then()`)", "`break`", "`delete`"],
      ans: 0,
    },
    {
      q: "Hàm tính tổng viết xong nhưng kết quả gọi hàm lại ra `None`/`undefined` là do?",
      opts: ["Thiếu câu lệnh `return` kết quả", "Đặt tên hàm quá hay", "Dùng biến cục bộ"],
      ans: 0,
    },
    {
      q: "Mọi hàm đệ quy bắt buộc phải có thành phần nào để không tràn Stack?",
      opts: ["Điều kiện cơ sở dừng đệ quy (Base Case)", "Ít nhất 10 tham số", "Biến toàn cục"],
      ans: 0,
    },
    {
      q: `Trong bài "${sessionTitle}", thói quen Debug tốt nhất của lập trình viên ${trackKey.toUpperCase()} là?`,
      opts: [
        "Đọc kỹ dòng báo lỗi & kiểm tra từng bước nhỏ",
        "Xóa toàn bộ file viết lại từ đầu",
        "Đoán mò không chạy thử",
      ],
      ans: 0,
    },
  ];

  const bugs: CityBugMonster[] = BUGDEX_SPECIES_CATALOG.map((spec, idx) => {
    const aiQ = aiQuestions?.[idx];
    if (aiQ && aiQ.options.length >= 3) {
      // Rút gọn 4 đáp án xuống 3 đáp án luôn giữ đáp án đúng
      const correctText = aiQ.options[aiQ.correctIndex];
      const wrongOpts = aiQ.options.filter((_, oi) => oi !== aiQ.correctIndex).slice(0, 2);
      const slot = (idx % 3) as 0 | 1 | 2;
      const merged: string[] = [...wrongOpts];
      merged.splice(slot, 0, correctText);
      return {
        id: `bug-${spec.species}-${idx}`,
        name: `${spec.emoji} ${spec.name}`,
        species: spec.species,
        districtLabel: spec.districtLabel,
        x: spec.x,
        z: spec.z,
        accentHex: spec.accentHex,
        question: aiQ.question,
        options: [
          merged[0] ?? "Phương án A",
          merged[1] ?? "Phương án B",
          merged[2] ?? "Phương án C",
        ],
        correctIndex: slot,
        caughtByName: null,
      };
    }

    const fb = defaultQuestions[idx % defaultQuestions.length];
    return {
      id: `bug-${spec.species}-${idx}`,
      name: `${spec.emoji} ${spec.name}`,
      species: spec.species,
      districtLabel: spec.districtLabel,
      x: spec.x,
      z: spec.z,
      accentHex: spec.accentHex,
      question: fb.q,
      options: fb.opts,
      correctIndex: fb.ans,
      caughtByName: null,
    };
  });

  return {
    sessionTitle,
    bugs,
  };
}

export function resolveLatestSessionTopicLabel(
  recentSessions: ClassroomSessionTopic[],
  courseName: string
): string {
  const withContent = recentSessions.find(
    (s) => (s.title && s.title.trim()) || (s.content && s.content.trim())
  );
  if (!withContent) return courseName;
  return `Buổi ${withContent.sessionNumber}: ${withContent.title || courseName}`;
}
