import type { AABB } from "./types";

export type GrabbablePropKind =
  | "basketball"
  | "beach_ball"
  | "rubber_duck"
  | "frisbee"
  | "laptop"
  | "robot_mini"
  | "book_algo"
  | "trophy"
  | "guitar"
  | "boba_cup"
  | "coffee_cup"
  | "coconut_drink"
  | "ice_cream"
  | "traffic_cone"
  | "banh_mi"
  | "pho_bowl"
  | "skewer_bbq"
  | "grilled_corn"
  | "sugarcane_cup"
  | "burger_box";

export interface GrabbablePropMeta {
  kind: GrabbablePropKind;
  emoji: string;
  label: string;
  twoHanded: boolean;
  bounce: number;
  radius: number;
  floatsOnWater: boolean;
  glideGravityScale: number;
  accentHex: string;
}

export const GRABBABLE_PROP_META: Record<GrabbablePropKind, GrabbablePropMeta> = {
  basketball: {
    kind: "basketball",
    emoji: "🏀",
    label: "Bóng Rổ Streetball",
    twoHanded: true,
    bounce: 0.74,
    radius: 0.25,
    floatsOnWater: true,
    glideGravityScale: 1.0,
    accentHex: "#F97316",
  },
  beach_ball: {
    kind: "beach_ball",
    emoji: "🏖️",
    label: "Bóng Biển Bảy Màu",
    twoHanded: true,
    bounce: 0.8,
    radius: 0.32,
    floatsOnWater: true,
    glideGravityScale: 0.72,
    accentHex: "#38BDF8",
  },
  rubber_duck: {
    kind: "rubber_duck",
    emoji: "🦆",
    label: "Vịt Cao Su Debug",
    twoHanded: true,
    bounce: 0.54,
    radius: 0.26,
    floatsOnWater: true,
    glideGravityScale: 0.9,
    accentHex: "#FACC15",
  },
  frisbee: {
    kind: "frisbee",
    emoji: "🥏",
    label: "Đĩa Bay Frisbee Neon",
    twoHanded: false,
    bounce: 0.42,
    radius: 0.24,
    floatsOnWater: true,
    glideGravityScale: 0.46,
    accentHex: "#EC4899",
  },
  laptop: {
    kind: "laptop",
    emoji: "💻",
    label: "Laptop CodeLuma Air",
    twoHanded: true,
    bounce: 0.14,
    radius: 0.28,
    floatsOnWater: false,
    glideGravityScale: 1.05,
    accentHex: "#22D3EE",
  },
  robot_mini: {
    kind: "robot_mini",
    emoji: "🤖",
    label: "Robot Mini Luma",
    twoHanded: true,
    bounce: 0.28,
    radius: 0.25,
    floatsOnWater: false,
    glideGravityScale: 1.0,
    accentHex: "#38BDF8",
  },
  book_algo: {
    kind: "book_algo",
    emoji: "📘",
    label: "Sách Bí Kíp Thuật Toán",
    twoHanded: false,
    bounce: 0.18,
    radius: 0.22,
    floatsOnWater: false,
    glideGravityScale: 1.0,
    accentHex: "#3B82F6",
  },
  trophy: {
    kind: "trophy",
    emoji: "🏆",
    label: "Cúp Vô Địch Hackathon",
    twoHanded: true,
    bounce: 0.22,
    radius: 0.24,
    floatsOnWater: false,
    glideGravityScale: 1.05,
    accentHex: "#F59E0B",
  },
  guitar: {
    kind: "guitar",
    emoji: "🎸",
    label: "Đàn Guitar Acoustic",
    twoHanded: true,
    bounce: 0.24,
    radius: 0.3,
    floatsOnWater: false,
    glideGravityScale: 1.0,
    accentHex: "#D97706",
  },
  boba_cup: {
    kind: "boba_cup",
    emoji: "🧋",
    label: "Ly Trà Sữa Trân Châu",
    twoHanded: false,
    bounce: 0.2,
    radius: 0.16,
    floatsOnWater: false,
    glideGravityScale: 1.0,
    accentHex: "#FB923C",
  },
  coffee_cup: {
    kind: "coffee_cup",
    emoji: "☕",
    label: "Ly Cà Phê Espresso",
    twoHanded: false,
    bounce: 0.18,
    radius: 0.16,
    floatsOnWater: false,
    glideGravityScale: 1.0,
    accentHex: "#A16207",
  },
  coconut_drink: {
    kind: "coconut_drink",
    emoji: "🥥",
    label: "Trái Dừa Tươi Bờ Biển",
    twoHanded: false,
    bounce: 0.35,
    radius: 0.2,
    floatsOnWater: true,
    glideGravityScale: 1.0,
    accentHex: "#22C55E",
  },
  ice_cream: {
    kind: "ice_cream",
    emoji: "🍦",
    label: "Kem Ốc Quế Dâu Mát",
    twoHanded: false,
    bounce: 0.16,
    radius: 0.16,
    floatsOnWater: false,
    glideGravityScale: 1.0,
    accentHex: "#FB7185",
  },
  traffic_cone: {
    kind: "traffic_cone",
    emoji: "🚧",
    label: "Chóp Giao Thông Đô Thị",
    twoHanded: true,
    bounce: 0.36,
    radius: 0.24,
    floatsOnWater: false,
    glideGravityScale: 1.0,
    accentHex: "#F97316",
  },
  banh_mi: {
    kind: "banh_mi",
    emoji: "🥖",
    label: "Ổ Bánh Mì Sài Gòn Giòn Nóng",
    twoHanded: false,
    bounce: 0.22,
    radius: 0.18,
    floatsOnWater: false,
    glideGravityScale: 1.0,
    accentHex: "#F59E0B",
  },
  pho_bowl: {
    kind: "pho_bowl",
    emoji: "🍜",
    label: "Tô Phở Bò Gia Truyền",
    twoHanded: true,
    bounce: 0.15,
    radius: 0.22,
    floatsOnWater: false,
    glideGravityScale: 1.0,
    accentHex: "#EF4444",
  },
  skewer_bbq: {
    kind: "skewer_bbq",
    emoji: "🍢",
    label: "Xiên Thịt Nướng & Cá Viên",
    twoHanded: false,
    bounce: 0.2,
    radius: 0.16,
    floatsOnWater: false,
    glideGravityScale: 1.0,
    accentHex: "#EA580C",
  },
  grilled_corn: {
    kind: "grilled_corn",
    emoji: "🌽",
    label: "Bắp Nướng Mỡ Hành Hàng Rong",
    twoHanded: false,
    bounce: 0.24,
    radius: 0.17,
    floatsOnWater: false,
    glideGravityScale: 1.0,
    accentHex: "#FACC15",
  },
  sugarcane_cup: {
    kind: "sugarcane_cup",
    emoji: "🥤",
    label: "Ly Nước Mía Tắc Mát Lạnh",
    twoHanded: false,
    bounce: 0.18,
    radius: 0.16,
    floatsOnWater: false,
    glideGravityScale: 1.0,
    accentHex: "#84CC16",
  },
  burger_box: {
    kind: "burger_box",
    emoji: "🍔",
    label: "Burger Phô Mai Đặc Biệt",
    twoHanded: false,
    bounce: 0.22,
    radius: 0.19,
    floatsOnWater: false,
    glideGravityScale: 1.0,
    accentHex: "#FB923C",
  },
};

export interface GrabbablePropEntity {
  id: string;
  kind: GrabbablePropKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  spinVel: number;
  heldByUserId: string | null;
}

/** 14 Đồ vật 3D có thể Cầm lên tay, Kéo thả bằng Chuột đặt lên bàn, hoặc Ném vật lý khắp Thành phố! */
export function createInitialCityGrabbables(): GrabbablePropEntity[] {
  const seeds: {
    id: string;
    kind: GrabbablePropKind;
    x: number;
    y: number;
    z: number;
    yaw?: number;
  }[] = [
    { id: "prop-duck-plaza", kind: "rubber_duck", x: -3.2, y: 0, z: 3.4, yaw: 0.5 },
    { id: "prop-bball-arcade", kind: "basketball", x: 15.8, y: 0, z: -7.8, yaw: 0 },
    { id: "prop-frisbee-park", kind: "frisbee", x: -24.5, y: 0, z: 13.5, yaw: 0.2 },
    { id: "prop-beachball-pool", kind: "beach_ball", x: 31.5, y: 0.1, z: 21.5, yaw: 0 },
    { id: "prop-laptop-acad", kind: "laptop", x: -27.2, y: 1.19, z: -33.2, yaw: 0 },
    { id: "prop-robot-lab", kind: "robot_mini", x: -41.4, y: 0.78, z: -13.6, yaw: 0.3 },
    { id: "prop-book-lib", kind: "book_algo", x: -41.4, y: 0.78, z: -25.4, yaw: -0.2 },
    { id: "prop-trophy-expo", kind: "trophy", x: 40.2, y: 0.36, z: -33.6, yaw: 0 },
    { id: "prop-guitar-park", kind: "guitar", x: -40.3, y: 0.05, z: 15.2, yaw: 0.8 },
    { id: "prop-coffee-cafe", kind: "coffee_cup", x: 18.0, y: 0.78, z: -10.4, yaw: 0 },
    { id: "prop-boba-cafe", kind: "boba_cup", x: 24.0, y: 0.78, z: -10.4, yaw: 0 },
    { id: "prop-coconut-pool", kind: "coconut_drink", x: 28.5, y: 0.3, z: 14.2, yaw: 0 },
    { id: "prop-icecream-park", kind: "ice_cream", x: -25.0, y: 0, z: 10.6, yaw: 0 },
    { id: "prop-cone-street", kind: "traffic_cone", x: 6.4, y: 0, z: -6.1, yaw: 0 },
  ];

  return seeds.map((s) => ({
    id: s.id,
    kind: s.kind,
    x: s.x,
    y: s.y,
    z: s.z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: s.yaw ?? 0,
    spinVel: 0,
    heldByUserId: null,
  }));
}

/** Xác định mặt phẳng đỡ (mặt bàn Cafe / bàn Học viện / bục giảng / mặt nước hồ bơi / mặt đất) tại (x, z). */
export function getPropSupportHeightAt(
  x: number,
  z: number,
  kind: GrabbablePropKind,
  poolBounds: { minX: number; maxX: number; minZ: number; maxZ: number }
): { surfaceY: number; onWater: boolean } {
  // Mặt nước Hồ Bơi Bờ Biển
  if (
    x >= poolBounds.minX &&
    x <= poolBounds.maxX &&
    z >= poolBounds.minZ &&
    z <= poolBounds.maxZ
  ) {
    const floats = GRABBABLE_PROP_META[kind].floatsOnWater;
    return { surfaceY: floats ? 0.08 : -0.35, onWater: floats };
  }

  // 4 Bàn tròn Quán Cafe Góc Phố (x = 12, 18, 24, 30; z = -10.4)
  for (const cx of [12.0, 18.0, 24.0, 30.0]) {
    if (Math.hypot(x - cx, z - -10.4) <= 0.85) {
      return { surfaceY: 0.78, onWater: false };
    }
  }

  // Bàn đọc sách Thư viện & Trạm Lab AI
  for (const [tx, tz] of [
    [-48.2, -25.4],
    [-41.4, -25.4],
    [-48.2, -13.6],
    [-41.4, -13.6],
  ]) {
    if (Math.abs(x - tx) <= 1.28 && Math.abs(z - tz) <= 0.62) {
      return { surfaceY: 0.78, onWater: false };
    }
  }

  // Bàn Thầy Giáo (-28.2, -33.2) & Bục giảng Học Viện
  if (Math.abs(x - -28.2) <= 1.3 && Math.abs(z - -33.2) <= 0.62) {
    return { surfaceY: 1.19, onWater: false };
  }
  if (Math.abs(x - -24.0) <= 7.25 && Math.abs(z - -33.2) <= 1.8) {
    return { surfaceY: 0.3, onWater: false };
  }

  // Sân khấu Demo Day (43.5, -34.2)
  if (Math.abs(x - 43.5) <= 5.75 && Math.abs(z - -34.2) <= 1.9) {
    return { surfaceY: 0.36, onWater: false };
  }

  // Cầu cảng gỗ ven biển (x=35.0, z=37..43.8)
  if (Math.abs(x - 35.0) <= 2.1 && z >= 37.0 && z <= 43.8) {
    return { surfaceY: 0.24, onWater: false };
  }

  return { surfaceY: 0, onWater: false };
}

/** Tính vector vận tốc parabol chuẩn để ném đồ vật từ tay người chơi tới đúng điểm click chuột (targetX, targetZ)! */
export function computeThrowVelocityToPoint(
  fromX: number,
  fromY: number,
  fromZ: number,
  targetX: number,
  targetZ: number,
  kind: GrabbablePropKind
): { vx: number; vy: number; vz: number } {
  const meta = GRABBABLE_PROP_META[kind];
  const dx = targetX - fromX;
  const dz = targetZ - fromZ;
  const rawDist = Math.hypot(dx, dz);
  const clampedDist = Math.min(18.5, Math.max(1.8, rawDist));
  const dirX = rawDist > 0.01 ? dx / rawDist : 0;
  const dirZ = rawDist > 0.01 ? dz / rawDist : 1;

  const gravity = 18.5 * meta.glideGravityScale;
  const flightTime = Math.max(0.42, Math.min(1.15, clampedDist / 11.5));
  const vx = (dirX * clampedDist) / flightTime;
  const vz = (dirZ * clampedDist) / flightTime;
  const vy = Math.max(
    3.6,
    (0 - fromY + 0.5 * gravity * flightTime * flightTime) / flightTime
  );

  return { vx, vy, vz };
}

/** Mô phỏng vật lý 60 FPS (trọng lực, nảy đàn hồi, lướt gió Frisbee, nổi bập bềnh mặt nước & nảy tường) cho tất cả đồ vật 3D! */
export function stepGrabbableProps(
  props: GrabbablePropEntity[],
  dt: number,
  elapsedSec: number,
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  poolBounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  wallColliders: AABB[],
  draggedPropId: string | null = null
): GrabbablePropEntity[] {
  let anyChanged = false;

  const next = props.map((p, idx) => {
    if (p.heldByUserId || p.id === draggedPropId) return p;

    const meta = GRABBABLE_PROP_META[p.kind];
    const support = getPropSupportHeightAt(p.x, p.z, p.kind, poolBounds);
    const speedHoriz = Math.hypot(p.vx, p.vz);
    const aboveSurface = p.y > support.surfaceY + 0.006 || Math.abs(p.vy) > 0.05;

    if (!aboveSurface && speedHoriz < 0.02 && !support.onWater) {
      return p;
    }

    anyChanged = true;
    const gravity = 18.5 * meta.glideGravityScale;
    let vx = p.vx;
    let vy = p.vy;
    let vz = p.vz;
    let x = p.x;
    let y = p.y;
    let z = p.z;
    let yaw = p.yaw + p.spinVel * dt;
    let spinVel = p.spinVel * Math.max(0, 1 - 2.4 * dt);

    if (aboveSurface) {
      vy -= gravity * dt;
      vx *= Math.max(0, 1 - 0.55 * dt);
      vz *= Math.max(0, 1 - 0.55 * dt);
    }

    const nextX = x + vx * dt;
    const nextZ = z + vz * dt;
    y += vy * dt;

    // Phản xạ biên bản đồ
    if (nextX < bounds.minX + 0.5 || nextX > bounds.maxX - 0.5) {
      vx = -vx * 0.6;
    } else {
      x = nextX;
    }
    if (nextZ < bounds.minZ + 0.5 || nextZ > bounds.maxZ - 0.5) {
      vz = -vz * 0.6;
    } else {
      z = nextZ;
    }

    // Nảy khỏi các tường kính / thân xe điện khi ném ngang ở tầm thấp (y < 2.8)
    if (y < 2.8 && Math.hypot(vx, vz) > 0.15) {
      for (const box of wallColliders) {
        if (
          x + meta.radius > box.minX &&
          x - meta.radius < box.maxX &&
          z + meta.radius > box.minZ &&
          z - meta.radius < box.maxZ
        ) {
          const overlapX = Math.min(
            Math.abs(x + meta.radius - box.minX),
            Math.abs(box.maxX - (x - meta.radius))
          );
          const overlapZ = Math.min(
            Math.abs(z + meta.radius - box.minZ),
            Math.abs(box.maxZ - (z - meta.radius))
          );
          if (overlapX < overlapZ) {
            vx = -vx * 0.62;
            x = p.x;
          } else {
            vz = -vz * 0.62;
            z = p.z;
          }
          break;
        }
      }
    }

    const nextSupport = getPropSupportHeightAt(x, z, p.kind, poolBounds);
    if (nextSupport.onWater && y <= nextSupport.surfaceY + 0.08) {
      // Nổi bập bềnh trên mặt nước Hồ Bơi!
      y = nextSupport.surfaceY + Math.sin(elapsedSec * 2.6 + idx * 1.4) * 0.035;
      vy = 0;
      vx *= Math.max(0, 1 - 3.2 * dt);
      vz *= Math.max(0, 1 - 3.2 * dt);
      yaw += 0.35 * dt;
    } else if (y <= nextSupport.surfaceY) {
      y = nextSupport.surfaceY;
      if (Math.abs(vy) > 1.15) {
        vy = -vy * meta.bounce;
        vx *= 0.82;
        vz *= 0.82;
      } else {
        vy = 0;
        vx *= Math.max(0, 1 - 7.5 * dt);
        vz *= Math.max(0, 1 - 7.5 * dt);
        if (Math.hypot(vx, vz) < 0.04) {
          vx = 0;
          vz = 0;
          spinVel = 0;
        }
      }
    }

    return {
      ...p,
      x,
      y,
      z,
      vx,
      vy,
      vz,
      yaw,
      spinVel,
    };
  });

  return anyChanged ? next : props;
}
