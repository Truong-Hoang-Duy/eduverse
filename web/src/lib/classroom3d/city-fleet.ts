import type { AABB } from "./types";
import type { ZoneBounds } from "./layout";
import {
  ALL_OCEAN_ISLAND_FOOTPRINTS,
  MAINLAND_CONTINENTAL_SLOPE_OUTER,
  MAINLAND_SHALLOW_BEACH_WIDTH,
  OCEAN_SUBMARINE_CRUISE_Y,
  buildCoastalBalustradeColliders,
  buildOffshoreIslandBoatColliders,
  computeDistanceOutsideIsland,
  findNearestVietnamArchipelago,
} from "./ocean-diving";

export type CityCraftDomain =
  | "land"
  | "sea"
  | "submersible"
  | "rail"
  | "amphibious"
  | "air";

export type CityFleetCraftId =
  | "hoverboard"
  | "scooter"
  | "convertible"
  | "cyber_car"
  | "f1_kart"
  | "metro_train"
  | "jet_ski"
  | "speedboat"
  | "sailboat"
  | "luxury_yacht"
  | "nautilus_sub"
  | "hover_ufo"
  | "mini_copter";

export interface CityFleetCraftDef {
  id: CityFleetCraftId;
  emoji: string;
  name: string;
  shortName: string;
  domain: CityCraftDomain;
  categoryLabel: string;
  speed: number;
  accentHex: string;
  desc: string;
}

export const CITY_FLEET_CRAFTS: CityFleetCraftDef[] = [
  // 1) TÀU THỦY & DU THUYỀN TRÊN ĐẠI DƯƠNG 360°
  {
    id: "jet_ski",
    emoji: "🚤",
    name: "Mô Tô Nước Jet-Ski Turbo",
    shortName: "Mô tô nước",
    domain: "sea",
    categoryLabel: "Tàu thủy & Biển",
    speed: 17.2,
    accentHex: "#06B6D4",
    desc: "Cưỡi sóng siêu bốc 360° quanh đảo · Vệt bọt nước trắng xóa",
  },
  {
    id: "speedboat",
    emoji: "🛥️",
    name: "Ca Nô Cao Tốc Tuần Duyên",
    shortName: "Ca nô cao tốc",
    domain: "sea",
    categoryLabel: "Tàu thủy & Biển",
    speed: 18.8,
    accentHex: "#38BDF8",
    desc: "Mũi rẽ sóng tốc độ cao · Lướt vòng quanh vịnh biển Vice",
  },
  {
    id: "sailboat",
    emoji: "⛵",
    name: "Thuyền Buồm Gió Biển Hải Âu",
    shortName: "Thuyền buồm",
    domain: "sea",
    categoryLabel: "Tàu thủy & Biển",
    speed: 14.2,
    accentHex: "#FDE047",
    desc: "Thân gỗ ấm & cánh buồm lớn căng gió dạo biển thư thái",
  },
  {
    id: "luxury_yacht",
    emoji: "🛳️",
    name: "Du Thuyền Hoàng Gia 2 Tầng",
    shortName: "Du thuyền",
    domain: "sea",
    categoryLabel: "Tàu thủy & Biển",
    speed: 16.0,
    accentHex: "#F8FAFC",
    desc: "Du thuyền 2 tầng kính toàn cảnh sang trọng bậc nhất vịnh biển",
  },
  {
    id: "nautilus_sub",
    emoji: "🫧",
    name: "Tàu Ngầm Kính Cầu Nautilus 360°",
    shortName: "Tàu ngầm Nautilus",
    domain: "submersible",
    categoryLabel: "Tàu thủy & Biển",
    speed: 15.2,
    accentHex: "#22D3EE",
    desc: "Lặn sâu dưới đáy đại dương ngắm San hô, Đền Atlantis & Cá Voi Xanh (chở được 2 bạn đi cùng!)",
  },

  // 2) TÀU ĐIỆN ĐÔ THỊ & PHƯƠNG TIỆN BAY / ĐỆM TỪ
  {
    id: "metro_train",
    emoji: "🚆",
    name: "Tàu Điện Đô Thị CodeLuma Express",
    shortName: "Tàu điện",
    domain: "rail",
    categoryLabel: "Tàu điện & Bay",
    speed: 16.2,
    accentHex: "#10B981",
    desc: "Đầu tàu điện cao tốc khí động học chạy xuyên 12 khu phố",
  },
  {
    id: "mini_copter",
    emoji: "🚁",
    name: "Trực Thăng Mini SkyCopter",
    shortName: "Trực thăng",
    domain: "air",
    categoryLabel: "Tàu điện & Bay",
    speed: 19.4,
    accentHex: "#F43F5E",
    desc: "Bay tầm thấp vượt qua mọi tòa nhà, công viên và ra thẳng biển lớn!",
  },
  {
    id: "hover_ufo",
    emoji: "🛸",
    name: "Đĩa Bay Đệm Từ Lưỡng Cư UFO",
    shortName: "Đĩa bay UFO",
    domain: "amphibious",
    categoryLabel: "Tàu điện & Bay",
    speed: 17.0,
    accentHex: "#A855F7",
    desc: "Đệm từ lưỡng cư: chạy mượt trên phố và lao thẳng ra mặt biển!",
  },

  // 3) XE ĐUA & PHƯƠNG TIỆN ĐƯỜNG BỘ
  {
    id: "f1_kart",
    emoji: "🏁",
    name: "Xe Đua Công Thức Go-Kart F1",
    shortName: "Xe đua F1",
    domain: "land",
    categoryLabel: "Xe đường bộ",
    speed: 16.4,
    accentHex: "#EAB308",
    desc: "Cánh gió khí động học chuẩn trường đua F1 & dải tăng tốc",
  },
  {
    id: "convertible",
    emoji: "🏎️",
    name: "Xe Thể Thao Mui Trần",
    shortName: "Xe mui trần",
    domain: "land",
    categoryLabel: "Xe đường bộ",
    speed: 12.8,
    accentHex: "#EF4444",
    desc: "Sơn bóng theo màu áo nhân vật dạo đại lộ thành phố",
  },
  {
    id: "cyber_car",
    emoji: "🚓",
    name: "Siêu Xe Cyber Neon",
    shortName: "Siêu xe Cyber",
    domain: "land",
    categoryLabel: "Xe đường bộ",
    speed: 14.8,
    accentHex: "#F59E0B",
    desc: "Dải đèn Laser Cyberpunk rực sáng khi dạo phố đêm",
  },
  {
    id: "scooter",
    emoji: "🛵",
    name: "Xe Scooter Điện Campus",
    shortName: "Xe Scooter",
    domain: "land",
    categoryLabel: "Xe đường bộ",
    speed: 11.6,
    accentHex: "#10B981",
    desc: "Nhỏ gọn luồn lách qua các con hẻm & công viên",
  },
  {
    id: "hoverboard",
    emoji: "🛹",
    name: "Ván Trượt Hoverboard Neon",
    shortName: "Hoverboard",
    domain: "land",
    categoryLabel: "Xe đường bộ",
    speed: 10.8,
    accentHex: "#22D3EE",
    desc: "Lướt ván điện tử cực hợp với lòng chảo Skatepark",
  },
];

export const CITY_FLEET_BY_ID: Record<CityFleetCraftId, CityFleetCraftDef> =
  Object.fromEntries(CITY_FLEET_CRAFTS.map((c) => [c.id, c])) as Record<
    CityFleetCraftId,
    CityFleetCraftDef
  >;

/** Biên hải trình rộng lớn 360° quanh đảo mở rộng 232m × 184m cho Tàu thuyền, Tàu ngầm, UFO, Trực thăng & Quần đảo Hoàng Sa – Trường Sa! */
export const SEA_NAVIGATION_BOUNDS: ZoneBounds = {
  minX: -285.0,
  maxX: 285.0,
  minZ: -255.0,
  maxZ: 265.0,
};

/** Khối đất liền đảo chính (232m × 184m) — tàu thủy chỉ chạy trên mặt biển bên ngoài khối này! */
export const ISLAND_SHORELINE_COLLIDER: AABB = {
  id: "island-dry-land-shoreline",
  minX: -116.2,
  maxX: 116.2,
  minZ: -92.2,
  maxZ: 92.2,
};

export interface HarborDockDef {
  id: string;
  name: string;
  emoji: string;
  /** Tọa độ đứng trên cầu cảng đất liền */
  landX: number;
  landZ: number;
  landYaw: number;
  /** Tọa độ hạ thủy con tàu ngay dưới mặt nước biển cạnh bến */
  seaX: number;
  seaZ: number;
  seaYaw: number;
  featuredCraftId: CityFleetCraftId;
}

export const CITY_HARBOR_DOCKS: HarborDockDef[] = [
  {
    id: "dock-sunset-marina",
    name: "Bến Du Thuyền Bờ Nam",
    emoji: "🛳️",
    landX: 64.0,
    landZ: 88.5,
    landYaw: 0,
    seaX: 64.0,
    seaZ: 103.5,
    seaYaw: 0,
    featuredCraftId: "luxury_yacht",
  },
  {
    id: "dock-west-harbor",
    name: "Bến Cảng Phố Hàng Rong (Bờ Tây)",
    emoji: "🛥️",
    landX: -112.5,
    landZ: 0.0,
    landYaw: -Math.PI / 2,
    seaX: -127.5,
    seaZ: 0.0,
    seaYaw: -Math.PI / 2,
    featuredCraftId: "speedboat",
  },
  {
    id: "dock-east-bay",
    name: "Bến Thuyền Phố Đèn Lồng (Bờ Đông)",
    emoji: "🚤",
    landX: 112.5,
    landZ: 24.0,
    landYaw: Math.PI / 2,
    seaX: 127.5,
    seaZ: 24.0,
    seaYaw: Math.PI / 2,
    featuredCraftId: "jet_ski",
  },
];

export interface SeaVoyageBuoy {
  id: string;
  name: string;
  emoji: string;
  x: number;
  z: number;
  colorHex: string;
}

/** 6 Phao Hải Trình phát sáng trên biển 360° để người chơi lái tàu khám phá quanh đảo! */
export const SEA_VOYAGE_BUOYS: SeaVoyageBuoy[] = [
  {
    id: "buoy-south-marina",
    name: "Cửa Vịnh Bến Du Thuyền Nam",
    emoji: "⚓",
    x: 32.0,
    z: 120.0,
    colorHex: "#38BDF8",
  },
  {
    id: "buoy-east-lighthouse",
    name: "Eo Biển Ngọn Hải Đăng Đông",
    emoji: "🗼",
    x: 148.0,
    z: 36.0,
    colorHex: "#FACC15",
  },
  {
    id: "buoy-north-bridge",
    name: "Hải Trình Vịnh Biển Bắc",
    emoji: "🌉",
    x: 0.0,
    z: -126.0,
    colorHex: "#22D3EE",
  },
  {
    id: "buoy-west-ferris",
    name: "Vịnh Bến Cảng Phía Tây",
    emoji: "🎡",
    x: -146.0,
    z: -34.0,
    colorHex: "#FB7185",
  },
  {
    id: "buoy-sw-coral",
    name: "Rạn San Hô Vịnh Nam",
    emoji: "🐠",
    x: -54.0,
    z: 122.0,
    colorHex: "#34D399",
  },
  {
    id: "buoy-ne-emerald",
    name: "Vịnh Ngọc Lục Bảo Đông Bắc",
    emoji: "🏝️",
    x: 138.0,
    z: -98.0,
    colorHex: "#A855F7",
  },
];

/** Kiểm tra tọa độ (x, z) có đang nằm ngoài khơi mặt biển quanh đảo không. */
export function isPositionAtSea(
  x: number,
  z: number,
  islandBounds: ZoneBounds
): boolean {
  return (
    x < islandBounds.minX - 0.6 ||
    x > islandBounds.maxX + 0.6 ||
    z < islandBounds.minZ - 0.6 ||
    z > islandBounds.maxZ + 0.6
  );
}

/** Tìm bến hạ thủy trên biển gần người chơi nhất khi gọi tàu thuyền. */
export function findNearestHarborDock(x: number, z: number): HarborDockDef {
  let best = CITY_HARBOR_DOCKS[0];
  let bestD = Infinity;
  for (const dock of CITY_HARBOR_DOCKS) {
    const d = Math.hypot(x - dock.landX, z - dock.landZ);
    if (d < bestD) {
      bestD = d;
      best = dock;
    }
  }
  return best;
}

/** Tìm bến cập bờ gần nhất: ưu tiên Cầu cảng Quần đảo Hoàng Sa / Trường Sa / Đảo Việt Nam nếu tàu đang neo gần đảo đó, ngược lại về Bến cảng Đảo Chính! */
export function findNearestLandingShore(
  x: number,
  z: number
): {
  name: string;
  landX: number;
  landZ: number;
  landYaw: number;
  seaX: number;
  seaZ: number;
  seaYaw: number;
  isArchipelago: boolean;
} {
  const nearestDock = findNearestHarborDock(x, z);
  const dockDist = Math.hypot(x - nearestDock.landX, z - nearestDock.landZ);
  const { archipelago, distance: archDist } = findNearestVietnamArchipelago(
    x,
    z
  );

  if (archDist <= Math.min(44.0, dockDist)) {
    return {
      name: archipelago.shortName,
      landX: archipelago.pierLandX,
      landZ: archipelago.pierLandZ,
      landYaw: archipelago.pierYaw,
      seaX: archipelago.pierSeaX,
      seaZ: archipelago.pierSeaZ,
      seaYaw: archipelago.pierYaw,
      isArchipelago: true,
    };
  }

  return {
    name: nearestDock.name,
    landX: nearestDock.landX,
    landZ: nearestDock.landZ,
    landYaw: nearestDock.landYaw,
    seaX: nearestDock.seaX,
    seaZ: nearestDock.seaZ,
    seaYaw: nearestDock.seaYaw,
    isArchipelago: false,
  };
}

/** Tính độ cao Y tự nhiên theo địa hình (nhấp nhô sóng biển khi ra khơi, bay lơ lửng với Trực thăng/UFO, Tàu ngầm tự nâng nhẹ khi vào vùng nước nông gần bờ/đảo!). */
export function computeCraftElevationY(
  craftId: CityFleetCraftId | null,
  isDriving: boolean,
  atSea: boolean,
  elapsedSec: number,
  x?: number,
  z?: number,
  islandBounds?: ZoneBounds
): number {
  if (!isDriving || !craftId) return 0;
  const def = CITY_FLEET_BY_ID[craftId];
  if (!def) return 0;

  if (def.domain === "air") {
    return 1.72 + Math.sin(elapsedSec * 2.6) * 0.1;
  }
  if (def.domain === "amphibious") {
    const base = atSea ? -0.58 : 0.36;
    return base + Math.sin(elapsedSec * 3.1) * 0.08;
  }
  if (def.domain === "submersible") {
    let depthFactor = 1.0;
    if (x !== undefined && z !== undefined && islandBounds) {
      const distMain = computeDistanceOutsideIsland(x, z, islandBounds);
      if (distMain < MAINLAND_CONTINENTAL_SLOPE_OUTER) {
        depthFactor = Math.min(
          depthFactor,
          Math.max(
            0,
            (distMain - MAINLAND_SHALLOW_BEACH_WIDTH) /
              (MAINLAND_CONTINENTAL_SLOPE_OUTER - MAINLAND_SHALLOW_BEACH_WIDTH)
          )
        );
      }
      for (const isl of ALL_OCEAN_ISLAND_FOOTPRINTS) {
        const d = Math.hypot(x - isl.x, z - isl.z);
        if (d < isl.shoalRadius) {
          depthFactor = Math.min(
            depthFactor,
            Math.max(
              0,
              (d - isl.beachRadius) /
                Math.max(1.0, isl.shoalRadius - isl.beachRadius)
            )
          );
        }
      }
    }
    const surfaceSubY = -1.38;
    const deepSubY =
      OCEAN_SUBMARINE_CRUISE_Y + Math.sin(elapsedSec * 2.0) * 0.12;
    return surfaceSubY + (deepSubY - surfaceSubY) * depthFactor;
  }
  if (def.domain === "sea") {
    return -0.92 + Math.sin(elapsedSec * 2.4) * 0.065;
  }
  return 0;
}

function pointHitsBox(x: number, z: number, r: number, box: AABB): boolean {
  const cx = Math.max(box.minX, Math.min(x, box.maxX));
  const cz = Math.max(box.minZ, Math.min(z, box.maxZ));
  const dx = x - cx;
  const dz = z - cz;
  return dx * dx + dz * dz < r * r;
}

function sweptPointHitsBox(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  r: number,
  box: AABB
): boolean {
  if (pointHitsBox(bx, bz, r, box)) return true;
  const dist = Math.hypot(bx - ax, bz - az);
  if (dist <= 0.04) return false;
  const samples = Math.min(512, Math.max(2, Math.ceil(dist / 0.1)));
  for (let i = 1; i < samples; i += 1) {
    const t = i / samples;
    if (pointHitsBox(ax + (bx - ax) * t, az + (bz - az) * t, r, box)) {
      return true;
    }
  }
  return false;
}

function depenetratePointFromBoxes(
  x: number,
  z: number,
  r: number,
  boxes: AABB[]
): { x: number; z: number } {
  let cx = x;
  let cz = z;
  for (let pass = 0; pass < 2; pass += 1) {
    let anyHit = false;
    for (const box of boxes) {
      const closestX = Math.max(box.minX, Math.min(cx, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(cz, box.maxZ));
      const dx = cx - closestX;
      const dz = cz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq >= r * r) continue;
      anyHit = true;
      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        const push = r - dist + 0.002;
        cx += (dx / dist) * push;
        cz += (dz / dist) * push;
      } else {
        const penLeft = cx - box.minX;
        const penRight = box.maxX - cx;
        const penTop = cz - box.minZ;
        const penBottom = box.maxZ - cz;
        const minPen = Math.min(penLeft, penRight, penTop, penBottom);
        if (minPen === penLeft) cx = box.minX - r - 0.003;
        else if (minPen === penRight) cx = box.maxX + r + 0.003;
        else if (minPen === penTop) cz = box.minZ - r - 0.003;
        else cz = box.maxZ + r + 0.003;
      }
    }
    if (!anyHit) break;
  }
  return { x: cx, z: cz };
}

/**
 * Giải va chạm thông minh theo từng miền phương tiện:
 * - `sea` (Tàu thủy/Du thuyền): chạy tự do trên đại dương 360° `SEA_NAVIGATION_BOUNDS`, không lao lên mặt đất liền đảo chính.
 * - `air` (Trực thăng SkyCopter): bay tự do qua cả Đảo lẫn Đại dương 360° (vượt trên nóc tòa nhà).
 * - `amphibious` (Đĩa bay UFO): đi trên đường phố (có tránh tường tòa nhà) VÀ lao thẳng ra mặt biển 360° không bị chặn ở bờ!
 * - `land` / `rail` / đi bộ: giữ an toàn trong biên đảo & chống đi xuyên mọi vật thể 3D 100%.
 */
export function resolveMultiDomainMovement(params: {
  prevX: number;
  prevZ: number;
  nextX: number;
  nextZ: number;
  craftId: CityFleetCraftId | null;
  isDriving: boolean;
  islandBounds: ZoneBounds;
  landColliders: AABB[];
  radius?: number;
}): { x: number; z: number } {
  const {
    prevX,
    prevZ,
    nextX,
    nextZ,
    craftId,
    isDriving,
    islandBounds,
    landColliders,
    radius = 0.44,
  } = params;

  const def = isDriving && craftId ? CITY_FLEET_BY_ID[craftId] : null;
  const domain: CityCraftDomain = def?.domain ?? "land";
  const onFootCanSwimOcean = !isDriving;

  const activeBounds =
    onFootCanSwimOcean ||
    domain === "sea" ||
    domain === "submersible" ||
    domain === "air" ||
    domain === "amphibious"
      ? SEA_NAVIGATION_BOUNDS
      : islandBounds;

  const clampedX = Math.max(
    activeBounds.minX + radius,
    Math.min(activeBounds.maxX - radius, nextX)
  );
  const clampedZ = Math.max(
    activeBounds.minZ + radius,
    Math.min(activeBounds.maxZ - radius, nextZ)
  );

  if (domain === "air") {
    return { x: clampedX, z: clampedZ };
  }

  const colliders: AABB[] =
    domain === "sea" || domain === "submersible"
      ? [ISLAND_SHORELINE_COLLIDER, ...buildOffshoreIslandBoatColliders()]
      : onFootCanSwimOcean
        ? [...landColliders, ...buildCoastalBalustradeColliders(islandBounds)]
        : landColliders;

  const safeStart = depenetratePointFromBoxes(prevX, prevZ, radius, colliders);
  const startX = Math.max(
    activeBounds.minX + radius,
    Math.min(activeBounds.maxX - radius, safeStart.x)
  );
  const startZ = Math.max(
    activeBounds.minZ + radius,
    Math.min(activeBounds.maxZ - radius, safeStart.z)
  );

  let finalX = clampedX;
  for (const box of colliders) {
    if (sweptPointHitsBox(startX, startZ, finalX, startZ, radius, box)) {
      finalX = startX;
      break;
    }
  }

  let finalZ = clampedZ;
  for (const box of colliders) {
    if (sweptPointHitsBox(finalX, startZ, finalX, finalZ, radius, box)) {
      finalZ = startZ;
      break;
    }
  }

  return { x: finalX, z: finalZ };
}
