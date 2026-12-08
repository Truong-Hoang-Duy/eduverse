import type { CourseTrackKey } from "@/lib/course-theme";

import {
  JUMP_PADS,
  QUIZ_ZONES,
  ROOM_BOUNDS,
  SOCCER_BOUNDS,
  type SoccerPitchBounds,
} from "./layout";
import type {
  BossRaidGameState,
  BugBossOrb,
  CaptureFlagGameState,
  GemEntity,
  GemRushGameState,
  LavaFloorGameState,
  LavaTile,
  PlayerState,
  QuizQuestion,
  SoccerBallState,
  SparkProjectile,
  TeamSide,
  TurfTile,
  TurfWarGameState,
} from "./types";

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

/** Xác định nhân vật đang đứng trong ô đáp án A(0), B(1), C(2), D(3) hay ngoài vùng (null). */
export function evaluateQuizZone(x: number, z: number): 0 | 1 | 2 | 3 | null {
  for (const zone of QUIZ_ZONES) {
    if (x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ) {
      return zone.index;
    }
  }
  return null;
}

/** Chấm điểm một vòng Quiz và cộng dồn vào bảng điểm lớp. */
export function scoreQuizRound(
  players: Pick<PlayerState, "userId" | "fullName" | "role" | "x" | "z">[],
  correctIndex: 0 | 1 | 2 | 3,
  previousScores: Record<string, { name: string; score: number }>
): {
  scores: Record<string, { name: string; score: number }>;
  lastAnswers: Record<string, number | null>;
} {
  const nextScores: Record<string, { name: string; score: number }> = {};
  for (const [id, entry] of Object.entries(previousScores)) {
    nextScores[id] = { ...entry };
  }
  const lastAnswers: Record<string, number | null> = {};

  for (const p of players) {
    if (p.role === "teacher") continue;
    const choice = evaluateQuizZone(p.x, p.z);
    lastAnswers[p.userId] = choice;
    const prev = nextScores[p.userId]?.score ?? 0;
    nextScores[p.userId] = {
      name: p.fullName,
      score: choice === correctIndex ? prev + 100 : prev,
    };
  }

  return { scores: nextScores, lastAnswers };
}

/** Xếp hạng Top người chơi theo điểm giảm dần. */
export function computeLeaderboard(
  scores: Record<string, { name: string; score: number }>,
  limit: number = 5
): { userId: string; name: string; score: number; rank: number }[] {
  return Object.entries(scores)
    .map(([userId, entry]) => ({
      userId,
      name: entry.name,
      score: entry.score,
    }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "vi"))
    .slice(0, limit)
    .map((item, idx) => ({ ...item, rank: idx + 1 }));
}

// ============================================================================
// 1. BOSS RAID: DIỆT TRÙM "MEGA BUG" (CO-OP 3D BOSS FIGHT)
// ============================================================================

export function spawnBossOrbs(count: number = 6, seed: number = Date.now()): BugBossOrb[] {
  const rand = createRng(seed);
  const orbs: BugBossOrb[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + rand() * 0.4;
    const radius = 5.2 + rand() * 3.8;
    orbs.push({
      id: `orb-${seed}-${i}`,
      x: Math.max(-10.5, Math.min(10.5, Math.cos(angle) * radius)),
      z: Math.max(-7.8, Math.min(7.8, Math.sin(angle) * radius)),
      collected: false,
    });
  }
  return orbs;
}

export function createBossRaidState(
  playerCount: number,
  now: number = Date.now()
): BossRaidGameState {
  const maxHp = Math.max(18, Math.min(60, Math.max(playerCount, 1) * 8 + 12));
  return {
    kind: "boss_raid",
    status: "active",
    bossName: "MEGA BUG 404",
    bossX: 0,
    bossZ: 0,
    hp: maxHp,
    maxHp,
    startedAt: now,
    endsAt: now + 75_000,
    laserSpeed: 1.05,
    dangerRings: spawnBossDangerRings(now),
    orbs: spawnBossOrbs(7, now),
    lastHitAt: 0,
    damageByUser: {},
  };
}

export function spawnBossDangerRings(
  now: number
): BossRaidGameState["dangerRings"] {
  const rand = createRng(now);
  return Array.from({ length: 3 }, (_, i) => {
    const angle = rand() * Math.PI * 2;
    const r = 3.5 + rand() * 4.8;
    return {
      id: `ring-${now}-${i}`,
      x: Math.max(-10, Math.min(10, Math.cos(angle) * r)),
      z: Math.max(-7.5, Math.min(7.5, Math.sin(angle) * r)),
      radius: 1.9,
      explodesAt: now + 2600 + i * 400,
    };
  });
}

/** Tính góc tia laser quét 360° của Boss đồng bộ theo thời gian thực. */
export function getBossLaserAngle(game: BossRaidGameState, now: number): number {
  const elapsedSec = Math.max(0, (now - game.startedAt) / 1000);
  // Boss càng ít máu quay càng nhanh cho kịch tính!
  const rageBoost = game.hp <= game.maxHp * 0.4 ? 1.38 : 1;
  return elapsedSec * game.laserSpeed * rageBoost;
}

/** Kiểm tra nhân vật có bị tia laser dưới chân quét trúng hay không (nhảy lên y > 0.72 né được!). */
export function isHitByBossLaser(
  player: { x: number; y: number; z: number },
  game: BossRaidGameState,
  now: number
): boolean {
  if (game.status !== "active") return false;
  if (player.y > 0.72) return false; // Nhảy qua tia laser an toàn!
  const dx = player.x - game.bossX;
  const dz = player.z - game.bossZ;
  const dist = Math.hypot(dx, dz);
  if (dist < 1.3 || dist > 11.2) return false;

  const angle = getBossLaserAngle(game, now);
  const lx = Math.cos(angle);
  const lz = Math.sin(angle);
  // Khoảng cách từ điểm tới đường thẳng laser đi qua tâm Boss (cả 2 cánh đối xứng)
  const perpDist = Math.abs(dx * -lz + dz * lx);
  return perpDist < 0.42;
}

export function applyBossDamage(
  game: BossRaidGameState,
  userId: string,
  fullName: string,
  damage: number,
  orbId: string | null,
  now: number
): BossRaidGameState {
  if (game.status !== "active") return game;
  let orbs = game.orbs;
  if (orbId) {
    const target = orbs.find((o) => o.id === orbId && !o.collected);
    if (!target) return game;
    orbs = orbs.map((o) => (o.id === orbId ? { ...o, collected: true } : o));
    // Hết orb thì tự sinh đợt orb mới ngay lập tức
    if (orbs.every((o) => o.collected)) {
      orbs = spawnBossOrbs(7, now + 17);
    }
  }
  const nextHp = Math.max(0, game.hp - damage);
  const damageByUser = { ...game.damageByUser };
  damageByUser[userId] = {
    name: fullName,
    damage: (damageByUser[userId]?.damage ?? 0) + damage,
  };
  return {
    ...game,
    hp: nextHp,
    orbs,
    lastHitAt: now,
    damageByUser,
    status: nextHp === 0 ? "victory" : "active",
  };
}

// ============================================================================
// 2. SÀN DUNG NHAM CODE (FLOOR IS LAVA — FALL GUYS 5×5 GRID)
// ============================================================================

const LAVA_SYMBOLS = ["if", "for", "def", "<div>", "bug", "AI"];
export const LAVA_GRID_ORIGIN = { x: -5.6, z: -5.6, tileSize: 2.6, gap: 0.2 };

export function createLavaFloorState(now: number = Date.now()): LavaFloorGameState {
  const tiles = buildLavaTiles(1, now);
  const safeSymbol = LAVA_SYMBOLS[0];
  return {
    kind: "lava_floor",
    status: "active",
    round: 1,
    phase: "countdown",
    phaseEndsAt: now + 4500,
    safeSymbolHint: safeSymbol,
    tiles: markLavaWarnings(tiles, safeSymbol, 1, now),
    eliminated: {},
    survivors: [],
  };
}

function buildLavaTiles(round: number, seed: number): LavaTile[] {
  const rand = createRng(seed + round * 97);
  const tiles: LavaTile[] = [];
  const step = LAVA_GRID_ORIGIN.tileSize + LAVA_GRID_ORIGIN.gap;
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 5; c += 1) {
      const sym = LAVA_SYMBOLS[Math.floor(rand() * LAVA_SYMBOLS.length)];
      tiles.push({
        id: `tile-${r}-${c}`,
        row: r,
        col: c,
        x: LAVA_GRID_ORIGIN.x + c * step,
        z: LAVA_GRID_ORIGIN.z + r * step,
        symbol: sym,
        status: "safe",
      });
    }
  }
  return tiles;
}

function markLavaWarnings(
  tiles: LavaTile[],
  safeSymbol: string,
  round: number,
  seed: number
): LavaTile[] {
  const rand = createRng(seed + round * 131);
  // Tỉ lệ ô sắp rụng tăng dần theo vòng (từ 45% lên 78%), nhưng luôn đảm bảo >= 4 ô an toàn!
  const dropChance = Math.min(0.78, 0.42 + round * 0.08);
  let safeCount = 0;

  const marked: LavaTile[] = tiles.map((tile) => {
    const isSymbolSafe = tile.symbol === safeSymbol;
    const keepSafe = isSymbolSafe || rand() > dropChance;
    if (keepSafe) safeCount += 1;
    return {
      ...tile,
      status: keepSafe ? "safe" : "warning",
    };
  });

  // Bảo đảm luôn có ít nhất 4 ô an toàn giữa sân
  if (safeCount < 4) {
    for (let i = 0; i < marked.length && safeCount < 4; i += 1) {
      if (marked[i].status !== "safe") {
        marked[i] = { ...marked[i], status: "safe", symbol: safeSymbol };
        safeCount += 1;
      }
    }
  }

  return marked;
}

/** Chuyển pha Sàn Dung Nham: Cảnh báo vàng → Sụp thành Dung nham → Vòng tiếp theo! */
export function advanceLavaRound(
  game: LavaFloorGameState,
  now: number
): LavaFloorGameState {
  if (game.status !== "active") return game;

  if (game.phase === "countdown") {
    return {
      ...game,
      phase: "dropping",
      phaseEndsAt: now + 3200,
      tiles: game.tiles.map((t) =>
        t.status === "warning" ? { ...t, status: "lava" } : t
      ),
    };
  }

  const nextRound = game.round + 1;
  if (nextRound > 6) {
    return { ...game, status: "finished" };
  }
  const nextSymbol = LAVA_SYMBOLS[(nextRound - 1) % LAVA_SYMBOLS.length];
  const freshTiles = buildLavaTiles(nextRound, now);
  return {
    ...game,
    round: nextRound,
    phase: "countdown",
    phaseEndsAt: now + Math.max(2800, 4600 - nextRound * 260),
    safeSymbolHint: nextSymbol,
    tiles: markLavaWarnings(freshTiles, nextSymbol, nextRound, now),
  };
}

/** Kiểm tra nhân vật có đang đứng trên ô Dung Nham (y thấp, không nhảy qua) hay không. */
export function isPlayerOnLavaTile(
  player: { x: number; y: number; z: number },
  game: LavaFloorGameState
): boolean {
  if (game.status !== "active" || game.phase !== "dropping") return false;
  if (player.y > 0.6) return false;
  const half = LAVA_GRID_ORIGIN.tileSize / 2;
  for (const tile of game.tiles) {
    if (tile.status !== "lava") continue;
    if (
      Math.abs(player.x - tile.x) <= half &&
      Math.abs(player.z - tile.z) <= half
    ) {
      return true;
    }
  }
  return false;
}

// ============================================================================
// 3. ĐUA SĂN NGỌC CODE SIÊU TỐC (CODE GEM RUSH — COMBO + MAGNET + SKY STARS)
// ============================================================================

export function spawnGemWave(wave: number, seed: number): GemEntity[] {
  const rand = createRng(seed + wave * 53);
  const gems: GemEntity[] = [];

  // 8 Lam Ngọc mặt đất (+10đ) đối xứng trong Đấu trường sạch
  for (let i = 0; i < 8; i += 1) {
    gems.push({
      id: `gem-b-${wave}-${i}`,
      kind: "blue",
      x: -10.2 + rand() * 20.4,
      y: 0.75,
      z: -7.4 + rand() * 14.8,
      points: 10,
      collected: false,
    });
  }

  // 3 Sao Vàng Bay Cao ngay trên 3 Bệ Phóng Nhảy Cao (+30đ — phải đạp Jump Pad bay lên lấy!)
  JUMP_PADS.forEach((pad, idx) => {
    gems.push({
      id: `gem-sky-${wave}-${idx}`,
      kind: "gold_sky",
      x: pad.x,
      y: 3.15,
      z: pad.z,
      points: 30,
      collected: false,
    });
  });

  // 2 Ngọc Sấm Sét Turbo + Nam châm hút ngọc (+15đ)
  for (let i = 0; i < 2; i += 1) {
    gems.push({
      id: `gem-turbo-${wave}-${i}`,
      kind: "turbo_magnet",
      x: -8 + i * 13 + (rand() - 0.5) * 3,
      y: 0.9,
      z: -2 + (rand() - 0.5) * 8,
      points: 15,
      collected: false,
    });
  }

  // 3 Bẫy Bug Giả Đỏ (-15đ nếu chạm phải!)
  for (let i = 0; i < 3; i += 1) {
    gems.push({
      id: `gem-trap-${wave}-${i}`,
      kind: "trap_bug",
      x: -9 + rand() * 16,
      y: 0.65,
      z: -5 + rand() * 11,
      points: -15,
      collected: false,
    });
  }

  return gems;
}

export function createGemRushState(now: number = Date.now()): GemRushGameState {
  return {
    kind: "gem_rush",
    status: "active",
    endsAt: now + 60_000,
    wave: 1,
    gems: spawnGemWave(1, now),
    scores: {},
  };
}

export function findTouchedGem(
  player: { x: number; y: number; z: number },
  gems: GemEntity[],
  magnetActive: boolean
): GemEntity | null {
  for (const gem of gems) {
    if (gem.collected) continue;
    const reach = gem.kind === "trap_bug" ? 0.95 : magnetActive ? 3.2 : 1.25;
    const horizDist = Math.hypot(player.x - gem.x, player.z - gem.z);
    const vertDist = Math.abs(player.y + 0.9 - gem.y);
    if (horizDist <= reach && vertDist <= (magnetActive ? 2.2 : 1.35)) {
      return gem;
    }
  }
  return null;
}

export function applyGemClaim(
  game: GemRushGameState,
  gemId: string,
  userId: string,
  fullName: string,
  comboMultiplier: number,
  now: number
): GemRushGameState {
  if (game.status !== "active") return game;
  const target = game.gems.find((g) => g.id === gemId && !g.collected);
  if (!target) return game;

  const delta =
    target.points > 0 ? target.points * Math.max(1, Math.min(4, comboMultiplier)) : target.points;

  let gems = game.gems.map((g) => (g.id === gemId ? { ...g, collected: true } : g));
  let wave = game.wave;
  const remainingGood = gems.filter((g) => !g.collected && g.kind !== "trap_bug").length;
  if (remainingGood <= 2) {
    wave += 1;
    gems = spawnGemWave(wave, now);
  }

  const prev = game.scores[userId] ?? { name: fullName, score: 0, bestCombo: 1 };
  const scores = {
    ...game.scores,
    [userId]: {
      name: fullName,
      score: Math.max(0, prev.score + delta),
      bestCombo: Math.max(prev.bestCombo, comboMultiplier),
    },
  };

  return { ...game, wave, gems, scores };
}

// ============================================================================
// 4. TIA NĂNG LƯỢNG LUMA SPARK (PHÍM F — VUI NHỘN & TẤN CÔNG BOSS!)
// ============================================================================

export function createSparkProjectile(
  ownerId: string,
  ownerName: string,
  origin: { x: number; y: number; z: number; yaw: number },
  color: string,
  now: number
): SparkProjectile {
  const speed = 16.5;
  const dirX = Math.sin(origin.yaw);
  const dirZ = Math.cos(origin.yaw);
  return {
    id: `spk-${ownerId}-${now}`,
    ownerId,
    ownerName,
    x: origin.x + dirX * 0.75,
    y: origin.y + 1.15,
    z: origin.z + dirZ * 0.75,
    vx: dirX * speed,
    vz: dirZ * speed,
    color,
    expiresAt: now + 1350,
  };
}

export function stepSparkProjectiles(
  sparks: SparkProjectile[],
  dt: number,
  now: number
): SparkProjectile[] {
  const alive: SparkProjectile[] = [];
  for (const s of sparks) {
    if (now >= s.expiresAt) continue;
    const nx = s.x + s.vx * dt;
    const nz = s.z + s.vz * dt;
    if (
      nx < ROOM_BOUNDS.minX ||
      nx > ROOM_BOUNDS.maxX ||
      nz < ROOM_BOUNDS.minZ ||
      nz > ROOM_BOUNDS.maxZ
    ) {
      continue;
    }
    alive.push({ ...s, x: nx, z: nz });
  }
  return alive;
}

// ============================================================================
// 5. GAME ĐỒNG ĐỘI HOT NHẤT: SPLATOON TURF WAR & GIMKIT CAPTURE THE CODE
// ============================================================================

export const TEAM_META: Record<
  TeamSide,
  { name: string; hex: string; lightHex: string; emoji: string }
> = {
  blue: {
    name: "Đội Xanh",
    hex: "#38BDF8",
    lightHex: "#BAE6FD",
    emoji: "🔵",
  },
  orange: {
    name: "Đội Cam",
    hex: "#FB923C",
    lightHex: "#FED7AA",
    emoji: "🟠",
  },
};

/** Chia đều toàn bộ người chơi online thành 2 đội Xanh vs Cam cân bằng. */
export function assignBalancedTwoTeams(
  userIds: string[],
  seed: number = Date.now()
): Record<string, TeamSide> {
  const unique = Array.from(new Set(userIds));
  const rand = createRng(seed);
  for (let i = unique.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [unique[i], unique[j]] = [unique[j], unique[i]];
  }
  const map: Record<string, TeamSide> = {};
  unique.forEach((uid, idx) => {
    map[uid] = idx % 2 === 0 ? "blue" : "orange";
  });
  return map;
}

export const TURF_GRID_ORIGIN = { x: -6.25, z: -6.25, tileSize: 2.35, gap: 0.15 };

export function createTurfWarState(
  userIds: string[],
  now: number = Date.now()
): TurfWarGameState {
  const step = TURF_GRID_ORIGIN.tileSize + TURF_GRID_ORIGIN.gap;
  const tiles: TurfTile[] = [];
  for (let r = 0; r < 6; r += 1) {
    for (let c = 0; c < 6; c += 1) {
      tiles.push({
        id: `turf-${r}-${c}`,
        row: r,
        col: c,
        x: TURF_GRID_ORIGIN.x + c * step,
        z: TURF_GRID_ORIGIN.z + r * step,
        owner: null,
      });
    }
  }
  return {
    kind: "turf_war",
    status: "active",
    endsAt: now + 60_000,
    teamByUser: assignBalancedTwoTeams(userIds, now),
    tiles,
    paintsByUser: {},
  };
}

/** Tìm danh sách ô Turf nằm trong bán kính tô màu (bước chân bán kính nhỏ, Bom sơn [F] bán kính lớn!). */
export function findPaintableTurfTileIds(
  x: number,
  z: number,
  team: TeamSide,
  tiles: TurfTile[],
  radius: number = 1.25
): string[] {
  const hits: string[] = [];
  for (const tile of tiles) {
    if (tile.owner === team) continue;
    if (Math.hypot(x - tile.x, z - tile.z) <= radius) {
      hits.push(tile.id);
    }
  }
  return hits;
}

export function applyTurfPaint(
  game: TurfWarGameState,
  tileIds: string[],
  team: TeamSide,
  userId: string,
  fullName: string
): TurfWarGameState {
  if (game.status !== "active" || tileIds.length === 0) return game;
  const idSet = new Set(tileIds);
  let paintedNow = 0;
  const tiles = game.tiles.map((t) => {
    if (idSet.has(t.id) && t.owner !== team) {
      paintedNow += 1;
      return { ...t, owner: team };
    }
    return t;
  });
  if (paintedNow === 0) return game;

  const prev = game.paintsByUser[userId] ?? { name: fullName, team, count: 0 };
  return {
    ...game,
    tiles,
    paintsByUser: {
      ...game.paintsByUser,
      [userId]: { name: fullName, team, count: prev.count + paintedNow },
    },
  };
}

export function computeTurfPercentages(tiles: TurfTile[]): {
  blueCount: number;
  orangeCount: number;
  bluePct: number;
  orangePct: number;
} {
  let blueCount = 0;
  let orangeCount = 0;
  for (const t of tiles) {
    if (t.owner === "blue") blueCount += 1;
    else if (t.owner === "orange") orangeCount += 1;
  }
  const total = Math.max(1, tiles.length);
  return {
    blueCount,
    orangeCount,
    bluePct: Math.round((blueCount / total) * 100),
    orangePct: Math.round((orangeCount / total) * 100),
  };
}

export const CTF_BASE_POS: Record<TeamSide, { x: number; z: number }> = {
  blue: { x: -9.6, z: 0 },
  orange: { x: 9.6, z: 0 },
};

export function createCaptureFlagState(
  userIds: string[],
  now: number = Date.now()
): CaptureFlagGameState {
  return {
    kind: "capture_flag",
    status: "active",
    endsAt: now + 75_000,
    targetScore: 3,
    teamByUser: assignBalancedTwoTeams(userIds, now),
    scores: { blue: 0, orange: 0 },
    flags: {
      blue: {
        team: "blue",
        homeX: CTF_BASE_POS.blue.x,
        homeZ: CTF_BASE_POS.blue.z,
        x: CTF_BASE_POS.blue.x,
        z: CTF_BASE_POS.blue.z,
        carrierId: null,
        carrierName: null,
      },
      orange: {
        team: "orange",
        homeX: CTF_BASE_POS.orange.x,
        homeZ: CTF_BASE_POS.orange.z,
        x: CTF_BASE_POS.orange.x,
        z: CTF_BASE_POS.orange.z,
        carrierId: null,
        carrierName: null,
      },
    },
    capturesByUser: {},
  };
}

export function applyCaptureFlagEvent(
  game: CaptureFlagGameState,
  evt:
    | { action: "pickup"; flagTeam: TeamSide; userId: string; fullName: string }
    | { action: "score"; scoringTeam: TeamSide; userId: string; fullName: string }
    | { action: "return"; flagTeam: TeamSide }
): CaptureFlagGameState {
  if (game.status !== "active") return game;

  if (evt.action === "pickup") {
    const flag = game.flags[evt.flagTeam];
    if (flag.carrierId) return game;
    return {
      ...game,
      flags: {
        ...game.flags,
        [evt.flagTeam]: {
          ...flag,
          carrierId: evt.userId,
          carrierName: evt.fullName,
        },
      },
    };
  }

  if (evt.action === "return") {
    const flag = game.flags[evt.flagTeam];
    return {
      ...game,
      flags: {
        ...game.flags,
        [evt.flagTeam]: {
          ...flag,
          x: flag.homeX,
          z: flag.homeZ,
          carrierId: null,
          carrierName: null,
        },
      },
    };
  }

  // action === "score": đội mang cờ đối thủ về tới căn cứ nhà!
  const enemyTeam: TeamSide = evt.scoringTeam === "blue" ? "orange" : "blue";
  const enemyFlag = game.flags[enemyTeam];
  const nextScore = game.scores[evt.scoringTeam] + 1;
  const scores = { ...game.scores, [evt.scoringTeam]: nextScore };
  const prevCap = game.capturesByUser[evt.userId] ?? {
    name: evt.fullName,
    team: evt.scoringTeam,
    count: 0,
  };

  return {
    ...game,
    scores,
    status: nextScore >= game.targetScore ? "finished" : "active",
    flags: {
      ...game.flags,
      [enemyTeam]: {
        ...enemyFlag,
        x: enemyFlag.homeX,
        z: enemyFlag.homeZ,
        carrierId: null,
        carrierName: null,
      },
    },
    capturesByUser: {
      ...game.capturesByUser,
      [evt.userId]: {
        name: evt.fullName,
        team: evt.scoringTeam,
        count: prevCap.count + 1,
      },
    },
  };
}

// ============================================================================
// 6. ĐÈN ĐỎ - ĐÈN XANH, BÓNG ĐÁ VẬT LÝ & CHIA ĐỘI
// ============================================================================

/** Kiểm tra người chơi có di chuyển lúc Đèn Đỏ trong Code Freeze không. */
export function isMovingDuringRedLight(
  prevPos: { x: number; z: number },
  nextPos: { x: number; z: number },
  threshold: number = 0.08
): boolean {
  return Math.hypot(nextPos.x - prevPos.x, nextPos.z - prevPos.z) > threshold;
}

/** Khởi tạo bóng đá chính giữa sân cỏ (Sân chơi hoặc Sân Bóng Đá 3-5-7). */
export function createInitialSoccerBall(
  bounds: SoccerPitchBounds = SOCCER_BOUNDS
): SoccerBallState {
  return {
    x: (bounds.minX + bounds.maxX) / 2,
    y: 0.34,
    z: (bounds.minZ + bounds.maxZ) / 2,
    vx: 0,
    vz: 0,
    scoreLeft: 0,
    scoreRight: 0,
    lastGoalAt: 0,
    lastKickerName: null,
  };
}

/** Khung thành mini-game Sút Phạt Đền Đá Banh 3-5-7 (vùng 3đ · 5đ · 7đ góc chữ A). */
export const SOCCER_357_GOAL_RECT = {
  left: 70,
  right: 350,
  top: 46,
  bottom: 176,
} as const;

/** Tính vùng điểm khung thành Đá Banh 3-5-7: 7đ (góc chữ A), 5đ (góc hiểm hai bên), 3đ (giữa gôn), 0đ (ra ngoài). */
export function evaluateGoalZonePoints(hitX: number, hitY: number): 0 | 3 | 5 | 7 {
  const { left, right, top, bottom } = SOCCER_357_GOAL_RECT;
  const inGoal =
    hitX >= left + 6 && hitX <= right - 6 && hitY >= top + 6 && hitY <= bottom;
  if (!inGoal) return 0;
  const isCornerX = hitX < left + 62 || hitX > right - 62;
  const isTopBin = isCornerX && hitY < top + 54;
  return isTopBin ? 7 : isCornerX ? 5 : 3;
}

/** Sút bóng sấm sét khi người chơi nhấn phím [F] ở gần quả bóng trên sân 3-5-7! */
export function applyPowerKickToBall(
  ball: SoccerBallState,
  player: { x: number; z: number; yaw: number; fullName: string },
  maxKickDistance: number = 2.1
): { ball: SoccerBallState; didKick: boolean } {
  const dist = Math.hypot(ball.x - player.x, ball.z - player.z);
  if (dist > maxKickDistance) return { ball, didKick: false };
  const dirX = Math.sin(player.yaw);
  const dirZ = Math.cos(player.yaw);
  return {
    didKick: true,
    ball: {
      ...ball,
      vx: dirX * 16.5,
      vz: dirZ * 16.5,
      lastKickerName: player.fullName,
    },
  };
}

/** Bước mô phỏng vật lý quả bóng: va chạm nhân vật → đá, ma sát êm, nảy tường & tính bàn thắng. */
export function stepSoccerBall(
  ball: SoccerBallState,
  players: Pick<PlayerState, "fullName" | "x" | "z" | "vx" | "vz">[],
  dt: number,
  now: number,
  bounds: SoccerPitchBounds = SOCCER_BOUNDS
): { ball: SoccerBallState; scoredSide: "left" | "right" | null; kicked: boolean } {
  let { x, z, vx, vz, scoreLeft, scoreRight, lastGoalAt, lastKickerName } = ball;
  let kicked = false;

  for (const p of players) {
    const dx = x - p.x;
    const dz = z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.001 && dist < 0.85) {
      const nx = dx / dist;
      const nz = dz / dist;
      const playerSpeed = Math.hypot(p.vx, p.vz);
      const impulse = Math.max(4.8, playerSpeed * 1.55 + 2.8);
      vx = nx * impulse;
      vz = nz * impulse;
      x = p.x + nx * 0.9;
      z = p.z + nz * 0.9;
      lastKickerName = p.fullName;
      kicked = true;
    }
  }

  x += vx * dt;
  z += vz * dt;

  const damping = Math.exp(-1.95 * dt);
  vx *= damping;
  vz *= damping;
  if (Math.hypot(vx, vz) < 0.05) {
    vx = 0;
    vz = 0;
  }

  let scoredSide: "left" | "right" | null = null;
  const inGoalZ = z >= bounds.goalMinZ && z <= bounds.goalMaxZ;
  const resetX = (bounds.minX + bounds.maxX) / 2;
  const resetZ = (bounds.minZ + bounds.maxZ) / 2;
  if (inGoalZ && x <= bounds.leftGoalX) {
    scoredSide = "left";
    scoreRight += 1;
    lastGoalAt = now;
    x = resetX;
    z = resetZ;
    vx = 0;
    vz = 0;
  } else if (inGoalZ && x >= bounds.rightGoalX) {
    scoredSide = "right";
    scoreLeft += 1;
    lastGoalAt = now;
    x = resetX;
    z = resetZ;
    vx = 0;
    vz = 0;
  } else {
    if (x < bounds.minX + 0.4) {
      x = bounds.minX + 0.4;
      vx = Math.abs(vx) * 0.72;
    } else if (x > bounds.maxX - 0.4) {
      x = bounds.maxX - 0.4;
      vx = -Math.abs(vx) * 0.72;
    }
    if (z < bounds.minZ + 0.4) {
      z = bounds.minZ + 0.4;
      vz = Math.abs(vz) * 0.72;
    } else if (z > bounds.maxZ - 0.4) {
      z = bounds.maxZ - 0.4;
      vz = -Math.abs(vz) * 0.72;
    }
  }

  return {
    ball: {
      x,
      y: 0.34,
      z,
      vx,
      vz,
      scoreLeft,
      scoreRight,
      lastGoalAt,
      lastKickerName,
    },
    scoredSide,
    kicked,
  };
}

/** Chia ngẫu nhiên danh sách học viên thành 2–4 đội công bằng. */
export function assignRandomTeams(
  studentIds: string[],
  groupCount: number,
  seed: number = Date.now()
): Record<string, number> {
  const safeGroups = Math.max(2, Math.min(4, groupCount));
  const copy = [...studentIds];
  const rand = createRng(seed);
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  const assignments: Record<string, number> = {};
  copy.forEach((id, idx) => {
    assignments[id] = idx % safeGroups;
  });
  return assignments;
}

/** Bộ câu hỏi trắc nghiệm dự phòng theo lộ trình môn (chạy tức thì kể cả khi chưa gọi AI). */
export function getFallbackQuizQuestions(trackKey: CourseTrackKey): QuizQuestion[] {
  const banks: Record<CourseTrackKey, QuizQuestion[]> = {
    scratch: [
      {
        id: "sc-1",
        question: "Trong Scratch, khối lệnh 'Liên tục (Forever)' thuộc nhóm màu nào?",
        options: ["Điều khiển (Control)", "Chuyển động (Motion)", "Hiển thị (Looks)", "Âm thanh (Sound)"],
        correctIndex: 0,
        explanation: "Khối 'Liên tục' giúp lặp mãi hành động và nằm ở nhóm Điều khiển màu cam.",
      },
      {
        id: "sc-2",
        question: "Để nhân vật di chuyển sang phải trên sân khấu Scratch, ta cần làm gì với tọa độ X?",
        options: ["Giảm X", "Tăng X", "Tăng Y", "Đặt Y bằng 0"],
        correctIndex: 1,
        explanation: "Trục X nằm ngang: đi sang phải nghĩa là tăng giá trị X.",
      },
      {
        id: "sc-3",
        question: "Muốn lưu điểm số của người chơi trong game Scratch, ta tạo thứ gì?",
        options: ["Trang phục mới", "Phông nền", "Biến số (Variable)", "Âm thanh"],
        correctIndex: 2,
        explanation: "Biến số (Variable) dùng để ghi nhớ và thay đổi điểm số, mạng sống hay thời gian.",
      },
      {
        id: "sc-4",
        question: "Khối 'Phát tin (Broadcast)' dùng để làm gì?",
        options: ["Xóa nhân vật", "Gửi tín hiệu giữa các nhân vật", "Đổi màu nền", "Dừng âm thanh"],
        correctIndex: 1,
        explanation: "Phát tin giúp các nhân vật phối hợp với nhau, ví dụ báo hiệu Thắng/Thua game.",
      },
      {
        id: "sc-5",
        question: "Khi muốn tạo nhiều viên đạn hoặc thiên thạch giống nhau, ta nên dùng tính năng nào?",
        options: ["Tạo bản sao (Clone)", "Vẽ 50 nhân vật riêng", "Tăng kích thước", "Ẩn sân khấu"],
        correctIndex: 0,
        explanation: "Tạo bản sao (Clone) giúp code gọn sạch và quản lý nhiều vật thể dễ dàng.",
      },
    ],
    game: [
      {
        id: "gm-1",
        question: "Trong lập trình game, vòng lặp cập nhật vị trí và xử lý va chạm mỗi khung hình thường gọi là gì?",
        options: ["Game Loop / Step Event", "Color Picker", "Zip Archive", "Static HTML"],
        correctIndex: 0,
        explanation: "Step Event / Game Loop chạy liên tục 60 lần/giây để cập nhật chuyển động và logic.",
      },
      {
        id: "gm-2",
        question: "Biến tốc độ ngang `hspeed` dương sẽ làm nhân vật đi hướng nào?",
        options: ["Đi lên trên", "Đi xuống dưới", "Đi sang phải", "Đứng yên"],
        correctIndex: 2,
        explanation: "Trong hệ tọa độ 2D màn hình, trục X tăng dần sang phải nên hspeed > 0 là đi sang phải.",
      },
      {
        id: "gm-3",
        question: "Hitbox (vùng va chạm) của nhân vật dùng để làm gì?",
        options: ["Phát nhạc nền", "Kiểm tra chạm tường hoặc kẻ địch", "Đổi font chữ", "Lưu file ảnh"],
        correctIndex: 1,
        explanation: "Hitbox giúp tính va chạm chính xác, công bằng và mượt mà trong game.",
      },
      {
        id: "gm-4",
        question: "Khi nhân vật nhảy lên rồi rơi xuống tự nhiên, yếu tố vật lý nào đang tác động?",
        options: ["Trọng lực (Gravity)", "Độ sáng màn hình", "Âm lượng", "Màu viền"],
        correctIndex: 0,
        explanation: "Trọng lực cộng dần vào vận tốc dọc (vspeed) mỗi khung hình để tạo đường nhảy parabol.",
      },
      {
        id: "gm-5",
        question: "Vì sao nên tách rõ trạng thái Menu, Đang chơi và Game Over trong game?",
        options: ["Để tăng dung lượng file", "Để điều khiển luồng game rõ ràng, dễ mở rộng", "Vì không thể dùng nút bấm", "Để tắt âm thanh"],
        correctIndex: 1,
        explanation: "Quản lý trạng thái game giúp kiểm soát chuyển màn, tính điểm và chơi lại sạch sẽ.",
      },
    ],
    app: [
      {
        id: "ap-1",
        question: "Trong Python, từ khóa nào dùng để định nghĩa một hàm (function)?",
        options: ["func", "define", "def", "method"],
        correctIndex: 2,
        explanation: "Python dùng từ khóa `def ten_ham():` để định nghĩa hàm tái sử dụng.",
      },
      {
        id: "ap-2",
        question: "Trong ứng dụng GUI (như PyQt / Tkinter), kết nối nút bấm với hàm xử lý gọi là cơ chế gì?",
        options: ["Signal & Slot / Event Handler", "Compiler", "CSS Grid", "SQL Join"],
        correctIndex: 0,
        explanation: "Khi người dùng nhấn nút, sự kiện (Signal) kích hoạt hàm xử lý (Slot/Handler).",
      },
      {
        id: "ap-3",
        question: "Kiểu dữ liệu nào trong Python lưu các cặp khóa – giá trị (key: value)?",
        options: ["list", "tuple", "dict", "int"],
        correctIndex: 2,
        explanation: "Dictionary (`dict`) lưu dữ liệu theo cặp key: value, rất tiện cho hồ sơ hoặc JSON.",
      },
      {
        id: "ap-4",
        question: "Để lưu dữ liệu ứng dụng không bị mất khi tắt chương trình, ta thường ghi ra định dạng nhẹ nào?",
        options: ["File JSON / CSV / SQLite", "Biến tạm trong RAM", "Ảnh JPG", "Comment trong code"],
        correctIndex: 0,
        explanation: "JSON, CSV hoặc SQLite lưu dữ liệu bền vững xuống ổ đĩa để mở lại lần sau.",
      },
      {
        id: "ap-5",
        question: "Lệnh `try ... except` trong Python giúp ứng dụng làm gì?",
        options: ["Chạy nhanh gấp 10 lần", "Bắt lỗi an toàn tránh văng app", "Tự vẽ giao diện", "Tự cài thư viện"],
        correctIndex: 1,
        explanation: "`try/except` xử lý tình huống bất ngờ (nhập sai, thiếu file) mà không làm crash ứng dụng.",
      },
    ],
    web: [
      {
        id: "wb-1",
        question: "Trong bộ ba làm Web, ngôn ngữ nào đảm nhận phần giao diện, bố cục và màu sắc?",
        options: ["HTML", "CSS", "SQL", "Python"],
        correctIndex: 1,
        explanation: "HTML dựng khung nội dung, CSS trang trí giao diện, còn JavaScript tạo tương tác.",
      },
      {
        id: "wb-2",
        question: "Thuộc tính CSS nào giúp căn giữa và xếp các phần tử linh hoạt theo hàng hoặc cột?",
        options: ["display: flex", "font-weight: bold", "border-style: solid", "opacity: 0"],
        correctIndex: 0,
        explanation: "Flexbox (`display: flex`) là công cụ cực mạnh để dàn trang gọn gàng và responsive.",
      },
      {
        id: "wb-3",
        question: "Trong JavaScript, phương thức nào lắng nghe sự kiện người dùng bấm vào một nút?",
        options: ["addEventListener('click', ...)", "console.log('click')", "Math.random()", "JSON.stringify()"],
        correctIndex: 0,
        explanation: "`addEventListener('click', fn)` gắn hàm phản hồi mỗi khi nút được nhấn.",
      },
      {
        id: "wb-4",
        question: "Vì sao trang web cần thiết kế Responsive?",
        options: ["Để chỉ mở được trên TV", "Để hiển thị đẹp trên cả điện thoại, tablet và máy tính", "Để giấu nút đăng nhập", "Để tắt hình ảnh"],
        correctIndex: 1,
        explanation: "Responsive Web tự co giãn bố cục theo kích thước màn hình của mọi thiết bị.",
      },
      {
        id: "wb-5",
        question: "`localStorage` trong trình duyệt dùng để làm gì?",
        options: ["Lưu dữ liệu nhỏ ngay trên trình duyệt người dùng", "Tạo máy chủ database toàn cầu", "Đổi tên miền web", "Nén video MP4"],
        correctIndex: 0,
        explanation: "`localStorage` giữ dữ liệu đơn giản (theme, giỏ hàng, nháp) khi tải lại trang.",
      },
    ],
    cs: [
      {
        id: "cs-1",
        question: "Thư viện Python nào phổ biến nhất để đọc file CSV và xử lý bảng dữ liệu DataFrame?",
        options: ["pandas", "turtle", "pygame", "flask"],
        correctIndex: 0,
        explanation: "Pandas cung cấp DataFrame mạnh mẽ để lọc, nhóm và phân tích dữ liệu bảng.",
      },
      {
        id: "cs-2",
        question: "Thuật toán tìm kiếm nhị phân (Binary Search) yêu cầu danh sách đầu vào phải như thế nào?",
        options: ["Chứa toàn số âm", "Đã được sắp xếp theo thứ tự", "Có đúng 10 phần tử", "Là chuỗi văn bản"],
        correctIndex: 1,
        explanation: "Binary Search chia đôi phạm vi tìm kiếm mỗi bước nên danh sách bắt buộc phải được sắp xếp.",
      },
      {
        id: "cs-3",
        question: "Trong Machine Learning, vì sao ta chia dữ liệu thành tập Train và tập Test?",
        options: ["Để xóa bớt dữ liệu", "Để kiểm tra mô hình dự đoán tốt trên dữ liệu chưa từng thấy", "Để vẽ biểu đồ tròn", "Để đổi tên cột"],
        correctIndex: 1,
        explanation: "Tập Test đánh giá khách quan xem mô hình có học thật hay chỉ học vẹt (overfitting).",
      },
      {
        id: "cs-4",
        question: "Độ phức tạp thời gian của việc tìm 1 phần tử trong mảng chưa sắp xếp bằng vòng lặp đơn là gì?",
        options: ["O(1)", "O(log n)", "O(n)", "O(n^2)"],
        correctIndex: 2,
        explanation: "Trong trường hợp xấu nhất phải duyệt qua tất cả n phần tử, nên là O(n).",
      },
      {
        id: "cs-5",
        question: "Cấu trúc dữ liệu ngăn xếp (Stack) hoạt động theo nguyên tắc nào?",
        options: ["Vào trước ra trước (FIFO)", "Vào sau ra trước (LIFO)", "Ngẫu nhiên", "Sắp xếp tăng dần"],
        correctIndex: 1,
        explanation: "Stack giống chồng đĩa: phần tử đặt vào sau cùng sẽ được lấy ra đầu tiên (LIFO).",
      },
    ],
    other: [
      {
        id: "ot-1",
        question: "Khi gặp lỗi (Bug) trong chương trình, bước đầu tiên lập trình viên giỏi nên làm là gì?",
        options: ["Xóa hết code viết lại", "Đọc kỹ thông báo lỗi và xác định vị trí dòng lỗi", "Tắt máy tính ngay", "Đổi hình nền"],
        correctIndex: 1,
        explanation: "Thông báo lỗi (error message) là manh mối trực tiếp chỉ ra nguyên nhân và vị trí bug.",
      },
      {
        id: "ot-2",
        question: "Vòng lặp (Loop) trong lập trình giúp ta giải quyết vấn đề gì?",
        options: ["Thực hiện lặp lại công việc gọn gàng không cần chép code", "Tăng độ sáng màn hình", "Đổi màu bàn phím", "Lưu ảnh chụp màn hình"],
        correctIndex: 0,
        explanation: "Vòng lặp giúp tự động hóa thao tác lặp lại nhiều lần một cách ngắn gọn và chính xác.",
      },
      {
        id: "ot-3",
        question: "Đặt tên biến rõ nghĩa (ví dụ `playerScore` thay vì `x1`) có lợi ích gì?",
        options: ["Code dễ đọc, dễ sửa và dễ làm việc nhóm hơn", "Máy tính chạy chậm hơn", "Bắt buộc để lưu file", "Tự động dịch sang tiếng Anh"],
        correctIndex: 0,
        explanation: "Clean Code bắt đầu từ việc đặt tên biến và hàm thể hiện đúng ý nghĩa của dữ liệu.",
      },
      {
        id: "ot-4",
        question: "Git và GitHub giúp lập trình viên làm gì hiệu quả nhất?",
        options: ["Lưu lịch sử phiên bản code và cộng tác dự án", "Chỉnh sửa video 4K", "Tăng tốc Wi-Fi", "Vẽ hoạt hình 3D"],
        correctIndex: 0,
        explanation: "Git quản lý lịch sử thay đổi mã nguồn để không sợ mất code và dễ chia sẻ sản phẩm.",
      },
      {
        id: "ot-5",
        question: "Trước khi chia sẻ sản phẩm cuối khóa với bạn bè & phụ huynh, điều quan trọng nhất là gì?",
        options: ["Kiểm thử kỹ các tính năng chính và thêm ảnh chụp minh họa", "Đổi tên file thành abc123", "Xóa hết mô tả sản phẩm", "Chỉ gửi 1 dòng trống"],
        correctIndex: 0,
        explanation: "Kiểm thử kỹ và trình bày rõ tính năng + hình ảnh giúp người xem hiểu và ấn tượng ngay!",
      },
    ],
  };

  return banks[trackKey] ?? banks.other;
}
