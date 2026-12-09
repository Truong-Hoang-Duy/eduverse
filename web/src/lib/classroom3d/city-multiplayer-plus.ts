import type { CityFleetCraftId } from "./city-fleet";
import type { GrabbablePropKind } from "./city-grabbables";

// ============================================================================
// 1. CHỞ BẠN CÙNG LỚP TRÊN XE / TRỰC THĂNG / DU THUYỀN (CO-OP CARPOOL & YACHT)
// ============================================================================

/** Số ghế hành khách đi cùng tối đa trên mỗi phương tiện (ngoài tài xế). */
export const CRAFT_PASSENGER_CAPACITY: Record<CityFleetCraftId, number> = {
  luxury_yacht: 5, // Tiệc trên boong Du thuyền 2 tầng!
  metro_train: 4,
  speedboat: 3,
  sailboat: 3,
  nautilus_sub: 2, // 2 bạn ngồi chung trong khoang kính cầu Tàu Ngầm Nautilus lặn đáy biển!
  convertible: 1, // Ghế phụ xe thể thao mui trần
  cyber_car: 1,
  mini_copter: 1, // Ghế phụ trực thăng
  hover_ufo: 2,
  jet_ski: 1, // Ôm ngồi sau mô tô nước
  f1_kart: 0,
  scooter: 0,
  hoverboard: 0,
};

export function getCraftPassengerCapacity(
  craftId: CityFleetCraftId | string | null | undefined
): number {
  if (!craftId) return 0;
  return (CRAFT_PASSENGER_CAPACITY as Record<string, number>)[craftId] ?? 0;
}

/**
 * Tọa độ cục bộ (localX, localY, localZ) của từng ghế hành khách trên thân phương tiện.
 * Trục +Z là mũi xe/mũi tàu, +X là mạn phải.
 */
const PASSENGER_LOCAL_SLOTS: Partial<
  Record<CityFleetCraftId, [number, number, number][]>
> = {
  luxury_yacht: [
    [0.82, 0.62, 0.35],
    [-0.82, 0.62, 0.35],
    [0.75, 0.62, -1.15],
    [-0.75, 0.62, -1.15],
    [0, 1.38, -0.45], // Tầng thượng Sundeck VIP!
  ],
  speedboat: [
    [0.54, 0.24, -0.35],
    [-0.54, 0.24, -0.35],
    [0, 0.24, -1.05],
  ],
  sailboat: [
    [0.52, 0.26, -0.42],
    [-0.52, 0.26, -0.42],
    [0, 0.26, 0.85],
  ],
  metro_train: [
    [0, 0.42, -1.05],
    [0, 0.42, -1.95],
    [0.44, 0.42, -1.5],
    [-0.44, 0.42, -1.5],
  ],
  convertible: [[0.42, 0.18, -0.18]],
  cyber_car: [[0.44, 0.18, -0.18]],
  mini_copter: [[0.4, 0.34, -0.1]],
  hover_ufo: [
    [0.62, 0.28, -0.32],
    [-0.62, 0.28, -0.32],
  ],
  nautilus_sub: [
    [0.48, 0.22, -0.28],
    [-0.48, 0.22, -0.28],
  ],
  jet_ski: [[0, 0.26, -0.62]],
};

export function computePassengerWorldPosition(
  driver: { x: number; y: number; z: number; yaw: number },
  craftId: CityFleetCraftId | string | null | undefined,
  seatIndex: number
): { x: number; y: number; z: number; yaw: number } {
  const slots = craftId
    ? PASSENGER_LOCAL_SLOTS[craftId as CityFleetCraftId]
    : undefined;
  const slot =
    slots && slots.length > 0
      ? slots[Math.max(0, seatIndex) % slots.length]
      : [0.48, 0.2, -0.45];

  const [lx, ly, lz] = slot;
  const sinY = Math.sin(driver.yaw);
  const cosY = Math.cos(driver.yaw);

  // Local +Z = hướng mũi xe (sinY, cosY), Local +X = vuông góc phải (cosY, -sinY)
  const wx = driver.x + lx * cosY + lz * sinY;
  const wz = driver.z - lx * sinY + lz * cosY;
  return {
    x: wx,
    y: driver.y + ly,
    z: wz,
    yaw: driver.yaw,
  };
}

// ============================================================================
// 2. NÉM – BẮT ĐỒ VẬT MULTIPLAYER & ÚP RỔ 3D TRỰC TIẾP NGOÀI SÂN PHỐ
// ============================================================================

export interface PropThrowPacket {
  propId: string;
  kind: GrabbablePropKind;
  throwerId: string;
  throwerName: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  ts: number;
}

export interface PropCatchPacket {
  propId: string;
  kind: GrabbablePropKind;
  catcherId: string;
  catcherName: string;
  throwerId: string;
  throwerName: string;
  comboCount: number;
  ts: number;
}

export interface StreetHoopScorePacket {
  scorerId: string;
  scorerName: string;
  distanceMeters: number;
  points: 2 | 3;
  hoopId: string;
  ts: number;
}

/** 2 Vành rổ 3D thật tại Sân Bóng Rổ Đường Phố 3x3 (Khu Liên Hợp Thể Thao Tây-Bắc). */
export const CITY_STREET_BASKETBALL_HOOPS: {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  rimRadius: number;
}[] = [
  {
    id: "hoop-north",
    label: "Rổ Bắc Sân NBA Street",
    x: -67.0,
    y: 2.75,
    z: -34.2,
    rimRadius: 0.92,
  },
  {
    id: "hoop-south",
    label: "Rổ Nam Sân NBA Street",
    x: -67.0,
    y: 2.75,
    z: -21.8,
    rimRadius: 0.92,
  },
];

/** Kiểm tra xem vật phẩm đang bay trên không có thể được người chơi khác bắt dính không. */
export function canCatchFlyingProp(
  prop: {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
  },
  throwerId: string,
  candidateUserId: string,
  candidatePos: { x: number; y: number; z: number },
  alreadyHolding: boolean
): boolean {
  if (alreadyHolding) return false;
  if (!throwerId || throwerId === candidateUserId) return false;
  const speed = Math.hypot(prop.vx, prop.vy, prop.vz);
  if (speed < 1.1) return false;
  const horiz = Math.hypot(prop.x - candidatePos.x, prop.z - candidatePos.z);
  const vert = Math.abs(prop.y - (candidatePos.y + 1.05));
  return horiz <= 1.75 && vert <= 1.65;
}

/** Kiểm tra quả bóng rổ ném ngoài thế giới 3D lọt vào vành rổ 3D! */
export function detectBasketballHoopSwish(
  prevPos: { x: number; y: number; z: number },
  nextPos: { x: number; y: number; z: number },
  vy: number
): { hoopId: string; x: number; z: number } | null {
  // Bóng có thể bay từ dưới lướt qua đỉnh hoặc rơi từ trên xuống qua mặt phẳng vành rổ
  if (vy > 2.2) return null;
  for (const hoop of CITY_STREET_BASKETBALL_HOOPS) {
    const dist = Math.hypot(nextPos.x - hoop.x, nextPos.z - hoop.z);
    const nearRimHeight =
      Math.abs(nextPos.y - hoop.y) <= 0.72 ||
      (prevPos.y >= hoop.y - 0.25 && nextPos.y <= hoop.y + 0.35);
    if (dist <= hoop.rimRadius && nearRimHeight) {
      return { hoopId: hoop.id, x: hoop.x, z: hoop.z };
    }
  }
  return null;
}

// ============================================================================
// 3. ĐUA XE F1 & ĐUA CA NÔ VÒNG QUANH ĐẢO TRỰC TIẾP NHIỀU NGƯỜI (LIVE GRAND PRIX)
// ============================================================================

export type GrandPrixTrackId = "f1_city_circuit" | "sea_island_regatta";

export type GrandPrixBoostKind = "o1_nitro" | "clean_shield" | "turbo_magnet";

export interface GrandPrixCheckpoint {
  index: number;
  label: string;
  x: number;
  z: number;
  yaw: number;
  radius: number;
  hasBoostBox?: boolean;
}

export interface GrandPrixTrackDef {
  id: GrandPrixTrackId;
  name: string;
  emoji: string;
  subtitle: string;
  defaultCraftId: CityFleetCraftId;
  domain: "land" | "sea";
  totalLaps: number;
  startGate: { x: number; z: number; yaw: number };
  accentHex: string;
  checkpoints: GrandPrixCheckpoint[];
}

export const GRAND_PRIX_TRACKS: Record<GrandPrixTrackId, GrandPrixTrackDef> = {
  f1_city_circuit: {
    id: "f1_city_circuit",
    name: "Chặng Đua F1 Đại Lộ CodeLuma",
    emoji: "🏎️",
    subtitle: "2 vòng xuyên Trường đua Go-Kart & Đại lộ Trung tâm — ăn hộp ? Nitro!",
    defaultCraftId: "f1_kart",
    domain: "land",
    totalLaps: 2,
    startGate: { x: -66.0, z: 10.5, yaw: 0 },
    accentHex: "#FACC15",
    checkpoints: [
      {
        index: 0,
        label: "CP1 · Khúc Cua Skatepark",
        x: -66.0,
        z: 34.0,
        yaw: Math.PI / 2,
        radius: 6.2,
        hasBoostBox: true,
      },
      {
        index: 1,
        label: "CP2 · Đại Lộ Công Viên Tây",
        x: -36.0,
        z: 2.0,
        yaw: Math.PI / 2,
        radius: 6.5,
      },
      {
        index: 2,
        label: "CP3 · Quảng Trường Đài Phun Nước",
        x: 0.0,
        z: 0.0,
        yaw: Math.PI / 2,
        radius: 7.0,
        hasBoostBox: true,
      },
      {
        index: 3,
        label: "CP4 · Đại Lộ Cyber Arcade Đông",
        x: 34.0,
        z: -2.0,
        yaw: Math.PI,
        radius: 6.5,
      },
      {
        index: 4,
        label: "CP5 · Vòng Cung Bắc Học Viện",
        x: 0.0,
        z: -26.0,
        yaw: -Math.PI / 2,
        radius: 6.8,
        hasBoostBox: true,
      },
      {
        index: 5,
        label: "ĐÍCH · Cổng Trường Đua Go-Kart",
        x: -66.0,
        z: 10.5,
        yaw: 0,
        radius: 6.5,
      },
    ],
  },
  sea_island_regatta: {
    id: "sea_island_regatta",
    name: "Đua Ca Nô & Mô Tô Nước 360° Quanh Đảo",
    emoji: "🚤",
    subtitle: "1 vòng hải trình lớn ôm trọn 4 bờ biển Địa Trung Hải & Ngọn Hải Đăng!",
    defaultCraftId: "jet_ski",
    domain: "sea",
    totalLaps: 1,
    startGate: { x: 64.0, z: 108.0, yaw: -Math.PI / 2 },
    accentHex: "#22D3EE",
    checkpoints: [
      {
        index: 0,
        label: "Hải Trình 1 · Vịnh Bãi Tắm Cát Vàng",
        x: -10.0,
        z: 110.0,
        yaw: -Math.PI / 2,
        radius: 9.5,
        hasBoostBox: true,
      },
      {
        index: 1,
        label: "Hải Trình 2 · Mũi Ghềnh Tây Nam",
        x: -130.0,
        z: 82.0,
        yaw: Math.PI,
        radius: 10.0,
      },
      {
        index: 2,
        label: "Hải Trình 3 · Bến Cảng Phố Hàng Rong",
        x: -134.0,
        z: -12.0,
        yaw: Math.PI,
        radius: 10.0,
        hasBoostBox: true,
      },
      {
        index: 3,
        label: "Hải Trình 4 · Vịnh Biển Bắc",
        x: -18.0,
        z: -110.0,
        yaw: Math.PI / 2,
        radius: 10.0,
      },
      {
        index: 4,
        label: "Hải Trình 5 · Mũi Ngọn Hải Đăng Đông",
        x: 130.0,
        z: -74.0,
        yaw: 0,
        radius: 10.0,
        hasBoostBox: true,
      },
      {
        index: 5,
        label: "ĐÍCH · Bến Du Thuyền Bờ Nam",
        x: 64.0,
        z: 108.0,
        yaw: -Math.PI / 2,
        radius: 9.5,
      },
    ],
  },
};

export interface GrandPrixRacerProgress {
  userId: string;
  fullName: string;
  lap: number; // 1..totalLaps
  nextCheckpointIndex: number; // 0..checkpoints.length-1
  finishedAtMs: number | null;
  elapsedMs: number | null;
}

export interface GrandPrixRaceState {
  raceId: string;
  trackId: GrandPrixTrackId;
  hostId: string;
  hostName: string;
  status: "lobby" | "countdown" | "racing" | "finished";
  lobbyEndsAt: number;
  raceStartsAt: number;
  racers: Record<string, GrandPrixRacerProgress>;
}

export type GrandPrixPacket =
  | { kind: "sync_state"; state: GrandPrixRaceState | null }
  | {
      kind: "join_race";
      raceId: string;
      userId: string;
      fullName: string;
    }
  | {
      kind: "checkpoint_hit";
      raceId: string;
      userId: string;
      fullName: string;
      lap: number;
      nextCheckpointIndex: number;
      finishedAtMs: number | null;
      elapsedMs: number | null;
    };

export function createGrandPrixLobby(
  trackId: GrandPrixTrackId,
  hostId: string,
  hostName: string,
  now: number = Date.now()
): GrandPrixRaceState {
  return {
    raceId: `gp-${trackId}-${now}`,
    trackId,
    hostId,
    hostName,
    status: "lobby",
    lobbyEndsAt: now + 10_000,
    raceStartsAt: now + 13_000,
    racers: {
      [hostId]: {
        userId: hostId,
        fullName: hostName,
        lap: 1,
        nextCheckpointIndex: 0,
        finishedAtMs: null,
        elapsedMs: null,
      },
    },
  };
}

export function advanceGrandPrixCheckpoint(
  race: GrandPrixRaceState,
  userId: string,
  fullName: string,
  playerPos: { x: number; z: number },
  now: number
): {
  updatedRace: GrandPrixRaceState;
  hitCheckpoint: GrandPrixCheckpoint | null;
  justFinished: boolean;
  gotBoost: GrandPrixBoostKind | null;
} {
  if (race.status !== "racing") {
    return {
      updatedRace: race,
      hitCheckpoint: null,
      justFinished: false,
      gotBoost: null,
    };
  }
  const track = GRAND_PRIX_TRACKS[race.trackId];
  const racer = race.racers[userId];
  if (!racer || racer.finishedAtMs !== null) {
    return {
      updatedRace: race,
      hitCheckpoint: null,
      justFinished: false,
      gotBoost: null,
    };
  }

  const cp = track.checkpoints[racer.nextCheckpointIndex];
  if (!cp) {
    return {
      updatedRace: race,
      hitCheckpoint: null,
      justFinished: false,
      gotBoost: null,
    };
  }

  const dist = Math.hypot(playerPos.x - cp.x, playerPos.z - cp.z);
  if (dist > cp.radius) {
    return {
      updatedRace: race,
      hitCheckpoint: null,
      justFinished: false,
      gotBoost: null,
    };
  }

  let nextIdx = racer.nextCheckpointIndex + 1;
  let nextLap = racer.lap;
  let finishedAtMs: number | null = null;
  let elapsedMs: number | null = null;
  let justFinished = false;

  if (nextIdx >= track.checkpoints.length) {
    if (nextLap >= track.totalLaps) {
      finishedAtMs = now;
      elapsedMs = Math.max(1000, now - race.raceStartsAt);
      justFinished = true;
      nextIdx = track.checkpoints.length - 1;
    } else {
      nextLap += 1;
      nextIdx = 0;
    }
  }

  const boosts: GrandPrixBoostKind[] = [
    "o1_nitro",
    "clean_shield",
    "turbo_magnet",
  ];
  const gotBoost = cp.hasBoostBox
    ? boosts[(cp.index + nextLap) % boosts.length]
    : null;

  const nextRacers: Record<string, GrandPrixRacerProgress> = {
    ...race.racers,
    [userId]: {
      userId,
      fullName,
      lap: nextLap,
      nextCheckpointIndex: nextIdx,
      finishedAtMs,
      elapsedMs,
    },
  };

  const allFinished = Object.values(nextRacers).every(
    (r) => r.finishedAtMs !== null
  );

  return {
    updatedRace: {
      ...race,
      status: allFinished ? "finished" : race.status,
      racers: nextRacers,
    },
    hitCheckpoint: cp,
    justFinished,
    gotBoost,
  };
}

export function formatRaceTimeMs(ms: number): string {
  const totalSec = Math.max(0, ms) / 1000;
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  const tenths = Math.floor((ms % 1000) / 100);
  return `${mins}:${String(secs).padStart(2, "0")}.${tenths}`;
}
