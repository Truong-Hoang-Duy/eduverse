import type { AABB } from "./types";
import type { ZoneBounds } from "./layout";

// ============================================================================
// 1. THÔNG SỐ VẬT LÝ MẶT BIỂN, BƠI LỘI & LẶN SÂU ĐẠI DƯƠNG (SCUBA DIVING)
// ============================================================================

export const OCEAN_SURFACE_Y = -1.16;
export const OCEAN_SURFACE_SWIM_Y = -1.52;
export const OCEAN_DIVE_CRUISE_Y = -6.75;
export const OCEAN_SUBMARINE_CRUISE_Y = -6.15;
export const OCEAN_SEABED_Y = -8.6;
/** Bề rộng dải Bãi Cát Vàng nông quanh bờ đảo chính — vào trong ngưỡng này người lặn tự động ngoi lên bờ mượt mà! */
export const MAINLAND_SHALLOW_BEACH_WIDTH = 6.8;
/** Đỉnh dốc thềm lục địa chuyển tiếp từ đáy lặn -6.75m lên mép bãi cát -1.52m (chống chui ngầm dưới vách đảo!). */
export const MAINLAND_CONTINENTAL_SLOPE_OUTER = 12.2;

// ============================================================================
// 1B. QUẦN ĐẢO HOÀNG SA · TRƯỜNG SA · NHÀ GIÀN DK1 & HẢI ĐẢO VIỆT NAM 3D
// ============================================================================

export type VietnamArchipelagoId =
  | "hoang_sa"
  | "truong_sa"
  | "nha_gian_dk1"
  | "ly_son"
  | "con_dao"
  | "phu_quoc";

export interface ArchipelagoSatelliteIslet {
  id: string;
  name: string;
  x: number;
  z: number;
  dryRadius: number;
  beachRadius: number;
  deckY: number;
}

export interface VietnamArchipelagoDef {
  id: VietnamArchipelagoId;
  emoji: string;
  name: string;
  shortName: string;
  sovereigntyTitle: string;
  coordBadge: string;
  x: number;
  z: number;
  dryRadius: number;
  beachRadius: number;
  shoalRadius: number;
  deckY: number;
  /** Điểm đáp trên cầu cảng / sân cột mốc của đảo khi cập thuyền hoặc dịch chuyển tới */
  pierLandX: number;
  pierLandZ: number;
  pierYaw: number;
  /** Điểm mặt biển sâu ngay trước cầu cảng đảo để hạ thủy tàu thuyền / bắt đầu lặn */
  pierSeaX: number;
  pierSeaZ: number;
  satellites: ArchipelagoSatelliteIslet[];
  rewardCoins: number;
  rewardXp: number;
  accentHex: string;
  heritageFact: string;
}

export const VIETNAM_SEA_ARCHIPELAGOS: VietnamArchipelagoDef[] = [
  {
    id: "hoang_sa",
    emoji: "🇻🇳",
    name: "Quần Đảo Hoàng Sa (Đảo Hoàng Sa · Phú Lâm · Tri Tôn)",
    shortName: "Quần Đảo Hoàng Sa",
    sovereigntyTitle: "QUẦN ĐẢO HOÀNG SA — VIỆT NAM",
    coordBadge: "16°32′B · 111°38′Đ — TP. Đà Nẵng, Việt Nam",
    x: 204.0,
    z: -46.0,
    dryRadius: 11.6,
    beachRadius: 15.8,
    shoalRadius: 21.5,
    deckY: -0.24,
    pierLandX: 194.5,
    pierLandZ: -46.0,
    pierYaw: Math.PI / 2,
    pierSeaX: 181.5,
    pierSeaZ: -46.0,
    satellites: [
      {
        id: "hoang_sa_phu_lam",
        name: "Đảo Phú Lâm (Hoàng Sa)",
        x: 226.0,
        z: -30.0,
        dryRadius: 6.4,
        beachRadius: 9.4,
        deckY: -0.28,
      },
      {
        id: "hoang_sa_tri_ton",
        name: "Đảo Tri Tôn (Hoàng Sa)",
        x: 190.0,
        z: -22.0,
        dryRadius: 5.8,
        beachRadius: 8.6,
        deckY: -0.28,
      },
    ],
    rewardCoins: 60,
    rewardXp: 75,
    accentHex: "#EF4444",
    heritageFact:
      "Quần đảo Hoàng Sa gồm hơn 30 đảo, bãi đá san hô và cồn cát giữa Biển Đông, nơi Hải đội Hoàng Sa đã cắm mốc, dựng bia chủ quyền Việt Nam từ hàng thế kỷ qua!",
  },
  {
    id: "truong_sa",
    emoji: "🇻🇳",
    name: "Quần Đảo Trường Sa (Trường Sa Lớn · Sinh Tồn · Đá Tây)",
    shortName: "Quần Đảo Trường Sa",
    sovereigntyTitle: "QUẦN ĐẢO TRƯỜNG SA — VIỆT NAM",
    coordBadge: "08°38′B · 111°55′Đ — Tỉnh Khánh Hòa, Việt Nam",
    x: 200.0,
    z: 146.0,
    dryRadius: 12.2,
    beachRadius: 16.5,
    shoalRadius: 22.5,
    deckY: -0.22,
    pierLandX: 190.0,
    pierLandZ: 146.0,
    pierYaw: Math.PI / 2,
    pierSeaX: 177.0,
    pierSeaZ: 146.0,
    satellites: [
      {
        id: "truong_sa_sinh_ton",
        name: "Đảo Sinh Tồn (Trường Sa)",
        x: 224.0,
        z: 161.0,
        dryRadius: 6.6,
        beachRadius: 9.6,
        deckY: -0.28,
      },
      {
        id: "truong_sa_da_tay",
        name: "Đảo Đá Tây (Trường Sa)",
        x: 178.0,
        z: 166.0,
        dryRadius: 6.0,
        beachRadius: 8.8,
        deckY: -0.28,
      },
    ],
    rewardCoins: 60,
    rewardXp: 75,
    accentHex: "#F59E0B",
    heritageFact:
      "Quần đảo Trường Sa nổi tiếng với rặng cây Bàng Vuông kiên cường trước sóng gió, những ngọn hải đăng dẫn đường hàng hải quốc tế và hệ sinh thái rạn san hô quý giá bậc nhất Biển Đông!",
  },
  {
    id: "nha_gian_dk1",
    emoji: "🏗️",
    name: "Nhà Giàn DK1 — Trạm Khoa Học Thềm Lục Địa Phía Nam",
    shortName: "Nhà Giàn DK1",
    sovereigntyTitle: "NHÀ GIÀN DK1 — THỀM LỤC ĐỊA VIỆT NAM",
    coordBadge: "08°02′B · 110°36′Đ — Thềm lục địa phía Nam",
    x: 112.0,
    z: 178.0,
    dryRadius: 7.4,
    beachRadius: 11.2,
    shoalRadius: 16.5,
    deckY: 0.28,
    pierLandX: 109.0,
    pierLandZ: 174.0,
    pierYaw: 0,
    pierSeaX: 109.0,
    pierSeaZ: 161.0,
    satellites: [],
    rewardCoins: 50,
    rewardXp: 65,
    accentHex: "#FACC15",
    heritageFact:
      "Cụm Nhà giàn DK1 (Dịch vụ - Khoa học - Kỹ thuật) sừng sững trên thềm lục địa phía Nam từ năm 1989 như những cột mốc thép giữa khơi xa bảo vệ vùng biển Tổ quốc!",
  },
  {
    id: "ly_son",
    emoji: "🌋",
    name: "Đảo Lý Sơn — Cổng Tò Vò Núi Lửa & Hải Đội Hoàng Sa",
    shortName: "Đảo Lý Sơn",
    sovereigntyTitle: "ĐẢO LÝ SƠN — QUẢNG NGÃI, VIỆT NAM",
    coordBadge: "15°23′B · 109°07′Đ — Tỉnh Quảng Ngãi",
    x: 104.0,
    z: -164.0,
    dryRadius: 10.4,
    beachRadius: 14.4,
    shoalRadius: 19.5,
    deckY: -0.24,
    pierLandX: 100.0,
    pierLandZ: -156.0,
    pierYaw: Math.PI,
    pierSeaX: 100.0,
    pierSeaZ: -143.0,
    satellites: [],
    rewardCoins: 45,
    rewardXp: 55,
    accentHex: "#38BDF8",
    heritageFact:
      "Đảo Lý Sơn được hình thành từ 5 miệng núi lửa cổ hàng triệu năm trước với vòm đá nham thạch Cổng Tò Vò kỳ vĩ — quê hương của Hải đội Hoàng Sa kiêm quản Bắc Hải!",
  },
  {
    id: "con_dao",
    emoji: "🐢",
    name: "Quần Đảo Côn Đảo — Hải Đăng Bảy Cạnh & Vườn Quốc Gia Biển",
    shortName: "Côn Đảo",
    sovereigntyTitle: "QUẦN ĐẢO CÔN ĐẢO — VIỆT NAM",
    coordBadge: "08°41′B · 106°36′Đ — Bà Rịa - Vũng Tàu",
    x: -54.0,
    z: 178.0,
    dryRadius: 10.4,
    beachRadius: 14.5,
    shoalRadius: 19.5,
    deckY: -0.24,
    pierLandX: -54.0,
    pierLandZ: 170.0,
    pierYaw: 0,
    pierSeaX: -54.0,
    pierSeaZ: 157.0,
    satellites: [],
    rewardCoins: 45,
    rewardXp: 55,
    accentHex: "#10B981",
    heritageFact:
      "Vườn Quốc gia Côn Đảo là nơi bảo tồn Rùa Biển Xanh (Vích) lớn nhất Việt Nam và sở hữu Ngọn Hải đăng Bảy Cạnh chiếu sáng từ năm 1884!",
  },
  {
    id: "phu_quoc",
    emoji: "🌅",
    name: "Đảo Ngọc Phú Quốc — Cầu Hôn Hoàng Hôn & Bãi Sao",
    shortName: "Đảo Phú Quốc",
    sovereigntyTitle: "ĐẢO NGỌC PHÚ QUỐC — VIỆT NAM",
    coordBadge: "10°13′B · 103°57′Đ — Tỉnh Kiên Giang",
    x: -204.0,
    z: 24.0,
    dryRadius: 11.4,
    beachRadius: 15.6,
    shoalRadius: 21.0,
    deckY: -0.24,
    pierLandX: -195.0,
    pierLandZ: 24.0,
    pierYaw: -Math.PI / 2,
    pierSeaX: -182.0,
    pierSeaZ: 24.0,
    satellites: [],
    rewardCoins: 45,
    rewardXp: 55,
    accentHex: "#EC4899",
    heritageFact:
      "Phú Quốc là hòn đảo lớn nhất Việt Nam với Bãi Sao cát trắng mịn, hệ sinh thái thảm cỏ biển, ngọc trai và rừng nguyên sinh Khu dự trữ sinh quyển thế giới UNESCO!",
  },
];

export const VIETNAM_ARCHIPELAGO_BY_ID: Record<
  VietnamArchipelagoId,
  VietnamArchipelagoDef
> = Object.fromEntries(
  VIETNAM_SEA_ARCHIPELAGOS.map((a) => [a.id, a])
) as Record<VietnamArchipelagoId, VietnamArchipelagoDef>;

export function findNearestVietnamArchipelago(
  x: number,
  z: number
): { archipelago: VietnamArchipelagoDef; distance: number } {
  let best = VIETNAM_SEA_ARCHIPELAGOS[0];
  let bestD = Infinity;
  for (const arch of VIETNAM_SEA_ARCHIPELAGOS) {
    const d = Math.hypot(x - arch.x, z - arch.z);
    if (d < bestD) {
      bestD = d;
      best = arch;
    }
  }
  return { archipelago: best, distance: bestD };
}

export interface OceanIslandFootprint {
  id: string;
  x: number;
  z: number;
  dryRadius: number;
  beachRadius: number;
  shoalRadius: number;
  deckY: number;
}

/** Toàn bộ mặt bằng các đảo ngoài khơi (6 Quần đảo Việt Nam + 4 Đảo vệ tinh + 3 Đảo Kho báu) để tự động ngoi lên khi bơi vào bờ đảo! */
export const ALL_OCEAN_ISLAND_FOOTPRINTS: OceanIslandFootprint[] = [
  ...VIETNAM_SEA_ARCHIPELAGOS.flatMap((arch) => [
    {
      id: arch.id,
      x: arch.x,
      z: arch.z,
      dryRadius: arch.dryRadius,
      beachRadius: arch.beachRadius,
      shoalRadius: arch.shoalRadius,
      deckY: arch.deckY,
    },
    ...arch.satellites.map((sat) => ({
      id: sat.id,
      x: sat.x,
      z: sat.z,
      dryRadius: sat.dryRadius,
      beachRadius: sat.beachRadius,
      shoalRadius: sat.beachRadius + 4.5,
      deckY: sat.deckY,
    })),
  ]),
  // 3 Đảo Kho Báu Ngoài Khơi (khớp tọa độ `SECRET_OFFSHORE_ISLANDS`)
  {
    id: "island-golden-turtle",
    x: 168.0,
    z: -134.0,
    dryRadius: 7.4,
    beachRadius: 13.5,
    shoalRadius: 18.2,
    deckY: -0.26,
  },
  {
    id: "island-neon-coral",
    x: -172.0,
    z: 132.0,
    dryRadius: 7.2,
    beachRadius: 13.0,
    shoalRadius: 17.8,
    deckY: -0.26,
  },
  {
    id: "island-binary-pirate",
    x: -166.0,
    z: -132.0,
    dryRadius: 7.8,
    beachRadius: 14.0,
    shoalRadius: 18.8,
    deckY: -0.26,
  },
];

/** Các cầu gỗ vượt biển nối từ mép bờ đảo chính Hoàng Sa / Trường Sa sang mép bờ các đảo san hô vệ tinh (0 đâm xuyên qua sân cột cờ!). */
export const ARCHIPELAGO_WOODEN_BRIDGES: {
  id: string;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  halfWidth: number;
  deckY: number;
}[] = VIETNAM_SEA_ARCHIPELAGOS.flatMap((arch) =>
  arch.satellites.map((sat) => {
    const dx = sat.x - arch.x;
    const dz = sat.z - arch.z;
    const dist = Math.hypot(dx, dz) || 1;
    const ux = dx / dist;
    const uz = dz / dist;
    return {
      id: `bridge-${sat.id}`,
      ax: Number((arch.x + ux * (arch.dryRadius - 0.5)).toFixed(2)),
      az: Number((arch.z + uz * (arch.dryRadius - 0.5)).toFixed(2)),
      bx: Number((sat.x - ux * (sat.dryRadius - 0.5)).toFixed(2)),
      bz: Number((sat.z - uz * (sat.dryRadius - 0.5)).toFixed(2)),
      halfWidth: 1.55,
      deckY: arch.deckY,
    };
  })
);

function distanceToSegment2D(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq <= 0.0001) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}

/** Hộp va chạm lõi đất khô các đảo ngoài khơi dành cho Tàu thuyền / Tàu ngầm (để tàu không ủi xuyên qua Cột cờ / Hải đăng trên đảo!). */
export function buildOffshoreIslandBoatColliders(): AABB[] {
  return ALL_OCEAN_ISLAND_FOOTPRINTS.map((isl) => {
    const r = isl.dryRadius * 0.78;
    return {
      id: `boat-isl-${isl.id}`,
      minX: isl.x - r,
      maxX: isl.x + r,
      minZ: isl.z - r,
      maxZ: isl.z + r,
    };
  });
}

/**
 * Các cổng mở tự nhiên dọc bờ biển (Vịnh Bãi Tắm Cát Vàng 38m, 3 Bến Cảng & 2 Đài Vọng Cảnh)
 * cho phép nhân vật đi bộ từ đất liền thẳng xuống bãi cát và bơi/lặn ra Đại Dương 360°!
 * Các đoạn lan can đá trắng còn lại vẫn giữ tường chắn AABB để không đi xuyên qua lan can.
 */
export function buildCoastalBalustradeColliders(
  islandBounds: ZoneBounds
): AABB[] {
  const minX = islandBounds.minX; // -86
  const maxX = islandBounds.maxX; // +86
  const minZ = islandBounds.minZ; // -68
  const maxZ = islandBounds.maxZ; // +68
  const t = 0.45;

  return [
    // Bờ Nam (z = +68): chừa Vịnh Bãi Tắm Cát Vàng [-21.5..17.5] & Bến Sunset Marina [56.5..70.5]
    { id: "coast-rail-s1", minX, maxX: -21.5, minZ: maxZ - t, maxZ: maxZ + t },
    { id: "coast-rail-s2", minX: 17.5, maxX: 56.5, minZ: maxZ - t, maxZ: maxZ + t },
    { id: "coast-rail-s3", minX: 70.5, maxX, minZ: maxZ - t, maxZ: maxZ + t },

    // Bờ Bắc (z = -68): chừa lối ra biển Đài Vọng Cảnh Bắc [-5.5..5.5]
    { id: "coast-rail-n1", minX, maxX: -5.5, minZ: minZ - t, maxZ: minZ + t },
    { id: "coast-rail-n2", minX: 5.5, maxX, minZ: minZ - t, maxZ: minZ + t },

    // Bờ Tây (x = -86): chừa Bến Cảng Đại Lộ Tây [-5.2..5.2]
    { id: "coast-rail-w1", minX: minX - t, maxX: minX + t, minZ, maxZ: -5.2 },
    { id: "coast-rail-w2", minX: minX - t, maxX: minX + t, minZ: 5.2, maxZ },

    // Bờ Đông (x = +86): chừa Đài Vọng Cảnh Đông [-5.0..5.0] & Bến Vịnh Ngọc [19.8..28.2]
    { id: "coast-rail-e1", minX: maxX - t, maxX: maxX + t, minZ, maxZ: -5.0 },
    { id: "coast-rail-e2", minX: maxX - t, maxX: maxX + t, minZ: 5.0, maxZ: 19.8 },
    { id: "coast-rail-e3", minX: maxX - t, maxX: maxX + t, minZ: 28.2, maxZ },
  ];
}

/**
 * Khoảng cách rời khỏi mép đảo chính ra phía biển (> 0 là đã ra vùng bãi cát dốc / nước biển).
 */
export function computeDistanceOutsideIsland(
  x: number,
  z: number,
  islandBounds: ZoneBounds
): number {
  const dx = Math.max(islandBounds.minX - x, 0, x - islandBounds.maxX);
  const dz = Math.max(islandBounds.minZ - z, 0, z - islandBounds.maxZ);
  return Math.hypot(dx, dz);
}

export interface OceanShoreEvaluation {
  /** Cao độ Y chuẩn xác theo mặt đất / cầu gỗ / bãi cát / mặt sóng / đáy lặn */
  targetY: number;
  /** Đang đứng trên nền khô ráo (Đảo chính, Đảo Hoàng Sa/Trường Sa/DK1, hoặc Cầu gỗ nối đảo) */
  onDryGround: boolean;
  /** Đang ở dải bãi cát nước nông ven bờ đất liền hoặc bờ đảo */
  inShallowBeach: boolean;
  /** Đang bơi sải trên mặt nước biển (tự mặc đồ bơi & sải tay) */
  inSurfaceSwim: boolean;
  /** Đang lặn Scuba thực sự dưới vùng nước sâu */
  inDeepScuba: boolean;
  /** Khi người chơi đang bật chế độ lặn (`isDiving`) mà bơi chạm vào BẤT KỲ bãi cát bờ đất liền hay bờ đảo nào -> TỰ ĐỘNG NGOI LÊN! */
  shouldAutoSurface: boolean;
  /** ID đảo ngoài khơi nếu đang đứng trên đảo hoặc bãi cát đảo đó */
  nearestIslandId: string | null;
}

/**
 * Bộ giải Địa hình Bờ Biển & Đảo Ngoài Khơi Thống Nhất:
 * - Khắc phục triệt để lỗi lặn xuyên ngầm vào thềm đá chân đảo / bãi cát:
 *   + Khi bơi từ ngoài khơi vào triền dốc lục địa (`12.2m -> 6.8m`) hoặc triền san hô quanh đảo Hoàng Sa / Trường Sa,
 *     cao độ thợ lặn tự động nâng êm từ `-6.75m` lên `-1.52m` dọc theo sườn dốc san hô.
 *   + Ngay khi chạm mép bãi cát nông (`<= 6.8m` ở đảo chính hoặc `<= beachRadius` ở mọi đảo ngoài khơi),
 *     `shouldAutoSurface = true` tự động đưa người chơi ngoi lên mặt nước, cởi đồ lặn và bước thẳng lên bãi cát khô ráo!
 */
export function evaluateOceanSurfaceAndShore(params: {
  x: number;
  z: number;
  islandBounds: ZoneBounds;
  isDiving: boolean;
  diveDepthOffset?: number;
  elapsedSec?: number;
}): OceanShoreEvaluation {
  const {
    x,
    z,
    islandBounds,
    isDiving,
    diveDepthOffset = 0,
    elapsedSec = 0,
  } = params;

  const distMain = computeDistanceOutsideIsland(x, z, islandBounds);

  // 1) Đang đứng hẳn trên mặt đất Đảo Chính Thành Phố
  if (distMain <= 0.12) {
    return {
      targetY: 0,
      onDryGround: true,
      inShallowBeach: false,
      inSurfaceSwim: false,
      inDeepScuba: false,
      shouldAutoSurface: isDiving,
      nearestIslandId: null,
    };
  }

  // 2) Đang ở dải Bãi Cát Vàng 6.8m quanh Đảo Chính (hoặc bậc cầu cảng): TỰ ĐỘNG NGOI LÊN & đi dốc mượt từ -1.52m lên 0m!
  if (distMain <= MAINLAND_SHALLOW_BEACH_WIDTH) {
    const t = distMain / MAINLAND_SHALLOW_BEACH_WIDTH; // 0 ở đại lộ -> 1 ở mép sóng
    const targetY = OCEAN_SURFACE_SWIM_Y * t;
    const isWadingOrSwimming = distMain > 3.2;
    return {
      targetY,
      onDryGround: !isWadingOrSwimming,
      inShallowBeach: true,
      inSurfaceSwim: isWadingOrSwimming,
      inDeepScuba: false,
      shouldAutoSurface: isDiving,
      nearestIslandId: null,
    };
  }

  // 3) Kiểm tra Cầu gỗ vượt biển nối các đảo trong cụm Hoàng Sa & Trường Sa
  for (const br of ARCHIPELAGO_WOODEN_BRIDGES) {
    const dSeg = distanceToSegment2D(x, z, br.ax, br.az, br.bx, br.bz);
    if (dSeg <= br.halfWidth) {
      return {
        targetY: br.deckY,
        onDryGround: true,
        inShallowBeach: false,
        inSurfaceSwim: false,
        inDeepScuba: false,
        shouldAutoSurface: isDiving,
        nearestIslandId: br.id,
      };
    }
  }

  // 4) Kiểm tra TẤT CẢ các Đảo Ngoài Khơi (Quần đảo Hoàng Sa, Trường Sa, Nhà Giàn DK1, Lý Sơn, Côn Đảo, Phú Quốc & 3 Đảo Kho báu)
  let minIslandShoalFactor = 1.0;
  for (const isl of ALL_OCEAN_ISLAND_FOOTPRINTS) {
    const d = Math.hypot(x - isl.x, z - isl.z);
    if (d <= isl.dryRadius) {
      return {
        targetY: isl.deckY,
        onDryGround: true,
        inShallowBeach: false,
        inSurfaceSwim: false,
        inDeepScuba: false,
        shouldAutoSurface: isDiving,
        nearestIslandId: isl.id,
      };
    }
    if (d <= isl.beachRadius) {
      const t =
        (d - isl.dryRadius) / Math.max(0.5, isl.beachRadius - isl.dryRadius);
      const targetY = isl.deckY + (OCEAN_SURFACE_SWIM_Y - isl.deckY) * t;
      const isWaterEdge = t >= 0.58;
      return {
        targetY,
        onDryGround: !isWaterEdge,
        inShallowBeach: true,
        inSurfaceSwim: isWaterEdge,
        inDeepScuba: false,
        shouldAutoSurface: isDiving,
        nearestIslandId: isl.id,
      };
    }
    if (d < isl.shoalRadius) {
      const f =
        (d - isl.beachRadius) /
        Math.max(1.0, isl.shoalRadius - isl.beachRadius);
      if (f < minIslandShoalFactor) {
        minIslandShoalFactor = f;
      }
    }
  }

  // 5) Ngoài vùng nước biển sâu (> 6.8m khỏi đảo chính & ngoài bãi cát các đảo)
  if (!isDiving) {
    return {
      targetY: OCEAN_SURFACE_SWIM_Y + Math.sin(elapsedSec * 2.3) * 0.06,
      onDryGround: false,
      inShallowBeach: false,
      inSurfaceSwim: true,
      inDeepScuba: false,
      shouldAutoSurface: false,
      nearestIslandId: null,
    };
  }

  // Đang lặn Scuba: nâng mượt theo triền dốc lục địa (12.2m -> 6.8m) hoặc sườn san hô quanh đảo để KHÔNG BAO GIỜ chui ngầm vào đá!
  const mainSlopeFactor =
    distMain < MAINLAND_CONTINENTAL_SLOPE_OUTER
      ? (distMain - MAINLAND_SHALLOW_BEACH_WIDTH) /
        (MAINLAND_CONTINENTAL_SLOPE_OUTER - MAINLAND_SHALLOW_BEACH_WIDTH)
      : 1.0;
  const depthFactor = Math.max(
    0,
    Math.min(1, mainSlopeFactor, minIslandShoalFactor)
  );
  const baseDive =
    Math.max(
      OCEAN_SEABED_Y + 0.85,
      Math.min(-2.4, OCEAN_DIVE_CRUISE_Y + diveDepthOffset)
    ) +
    Math.sin(elapsedSec * 1.8) * 0.12;
  const targetY =
    OCEAN_SURFACE_SWIM_Y + (baseDive - OCEAN_SURFACE_SWIM_Y) * depthFactor;

  return {
    targetY,
    onDryGround: false,
    inShallowBeach: false,
    inSurfaceSwim: false,
    inDeepScuba: true,
    shouldAutoSurface: false,
    nearestIslandId: null,
  };
}

/**
 * Tìm điểm nước sâu an toàn gần nhất khi người chơi bấm phím `[X]` để bắt đầu lặn
 * ngay lúc đang đứng trên đất liền, trên Bãi Cát Vàng nông hoặc trên đảo Hoàng Sa / Trường Sa!
 */
export function computeSafeDeepDiveEntry(
  x: number,
  z: number,
  islandBounds: ZoneBounds
): { needTeleport: boolean; targetX: number; targetZ: number } {
  const evalNow = evaluateOceanSurfaceAndShore({
    x,
    z,
    islandBounds,
    isDiving: true,
  });
  if (!evalNow.shouldAutoSurface) {
    return { needTeleport: false, targetX: x, targetZ: z };
  }

  // Nếu đang đứng trên hoặc sát một Quần đảo Biển Việt Nam -> nhảy lặn ngay ra rạn san hô trước cầu cảng đảo đó!
  const { archipelago, distance } = findNearestVietnamArchipelago(x, z);
  if (distance <= archipelago.shoalRadius + 6.0) {
    return {
      needTeleport: true,
      targetX: archipelago.pierSeaX,
      targetZ: archipelago.pierSeaZ,
    };
  }

  // Nếu đang đứng trên một trong 3 Đảo Kho báu -> đẩy nhẹ ra ngoài vành cát đảo 4.5m để lặn!
  for (const isl of ALL_OCEAN_ISLAND_FOOTPRINTS) {
    const d = Math.hypot(x - isl.x, z - isl.z);
    if (d <= isl.beachRadius + 1.0) {
      const dx = x - isl.x;
      const dz = z - isl.z;
      const len = Math.hypot(dx, dz) || 1;
      const pushR = isl.beachRadius + 4.5;
      return {
        needTeleport: true,
        targetX: Number((isl.x + (dx / len) * pushR).toFixed(1)),
        targetZ: Number((isl.z + (dz / len) * pushR).toFixed(1)),
      };
    }
  }

  // Nếu đang đứng ở mép Bãi Cát Vàng bờ Nam/Bắc/Đông/Tây của Đảo Chính -> phóng nhẹ thẳng ra vùng nước sâu cùng phía bờ đó!
  const distMain = computeDistanceOutsideIsland(x, z, islandBounds);
  if (distMain > 0.2) {
    const cx = Math.max(islandBounds.minX, Math.min(x, islandBounds.maxX));
    const cz = Math.max(islandBounds.minZ, Math.min(z, islandBounds.maxZ));
    const dx = x - cx;
    const dz = z - cz;
    const len = Math.hypot(dx, dz) || 1;
    return {
      needTeleport: true,
      targetX: Number((cx + (dx / len) * 13.5).toFixed(1)),
      targetZ: Number((cz + (dz / len) * 13.5).toFixed(1)),
    };
  }

  // Đang đứng sâu trong phố -> ra thẳng Vườn San Hô Vịnh Nam (-4, 118)
  return { needTeleport: true, targetX: -4.0, targetZ: 118.0 };
}

/** Kiểm tra người chơi đi bộ/bơi đang ở vùng nước biển (bơi sải mặt nước hoặc lặn sâu, KHÔNG tính khi đã bước lên đất khô trên đảo Hoàng Sa/Trường Sa!). */
export function isPlayerInOceanWater(
  x: number,
  z: number,
  islandBounds: ZoneBounds
): boolean {
  const ev = evaluateOceanSurfaceAndShore({
    x,
    z,
    islandBounds,
    isDiving: false,
  });
  return ev.inSurfaceSwim;
}

/**
 * Tính cao độ Y mục tiêu mượt mà khi đi từ Bậc thang Bãi cát -> Bơi trên mặt biển -> Lặn sâu -> Lên bờ Đảo Hoàng Sa / Trường Sa!
 */
export function computeOceanSwimmerTargetY(params: {
  x: number;
  z: number;
  islandBounds: ZoneBounds;
  isDiving: boolean;
  diveDepthOffset?: number;
  elapsedSec?: number;
}): number {
  return evaluateOceanSurfaceAndShore(params).targetY;
}

// ============================================================================
// 2. SÁU QUẦN XÃ ĐÁY ĐẠI DƯƠNG 3D (6 UNDERWATER BIOMES & WONDERS)
// ============================================================================

export type UnderwaterBiomeId =
  | "coral_garden"
  | "atlantis_ruins"
  | "sunken_galleon"
  | "whale_valley"
  | "jellyfish_forest"
  | "nautilus_station";

export interface UnderwaterBiomeDef {
  id: UnderwaterBiomeId;
  emoji: string;
  name: string;
  shortName: string;
  x: number;
  z: number;
  accentHex: string;
  desc: string;
}

export const UNDERWATER_BIOMES: UnderwaterBiomeDef[] = [
  {
    id: "coral_garden",
    emoji: "🪸",
    name: "Vườn San Hô Phát Quang Vịnh Nam",
    shortName: "Vườn San Hô",
    x: -4.0,
    z: 122.0,
    accentHex: "#22D3EE",
    desc: "Rạn san hô sừng hươu rực rỡ, sò ngọc trai khổng lồ và đàn cá nhiệt đới 160 con",
  },
  {
    id: "atlantis_ruins",
    emoji: "🏛️",
    name: "Thành Phố Cổ Atlantis Mã Nguồn",
    shortName: "Đền Atlantis",
    x: 128.0,
    z: 110.0,
    accentHex: "#38BDF8",
    desc: "Hàng cột đá cẩm thạch cổ đại dưới đáy biển & cổng cổ tự Thuật Toán phát sáng",
  },
  {
    id: "sunken_galleon",
    emoji: "🚢",
    name: "Xác Tàu Đắm Galleon Kho Báu",
    shortName: "Tàu Đắm Cổ",
    x: -128.0,
    z: 112.0,
    accentHex: "#F59E0B",
    desc: "Con tàu gỗ cổ nằm nghiêng dưới rạn đá cùng mỏ neo sắt và rương vàng",
  },
  {
    id: "whale_valley",
    emoji: "🐋",
    name: "Thung Lũng Cá Voi Xanh & Cá Đuối Manta",
    shortName: "Thung Lũng Cá Voi",
    x: -146.0,
    z: -20.0,
    accentHex: "#60A5FA",
    desc: "Bơi song hành cùng Cá Voi Xanh dài 9m và đàn Cá Đuối Manta sải cánh khổng lồ",
  },
  {
    id: "jellyfish_forest",
    emoji: "🪼",
    name: "Rừng Sứa Pha Lê Phát Quang",
    shortName: "Rừng Sứa Neon",
    x: 146.0,
    z: -18.0,
    accentHex: "#EC4899",
    desc: "Đàn sứa pha lê hồng - tím - lam phát sáng lung linh giữa lòng đại dương sâu",
  },
  {
    id: "nautilus_station",
    emoji: "🫧",
    name: "Trạm Nghiên Cứu Ngầm Nautilus & Mạch Khí",
    shortName: "Trạm Ngầm Nautilus",
    x: 12.0,
    z: -128.0,
    accentHex: "#10B981",
    desc: "Mái vòm kính nghiên cứu biển sâu, trạm nạp 100% Oxy và Tàu Ngầm Mini",
  },
];

export function findNearestUnderwaterBiome(
  x: number,
  z: number
): UnderwaterBiomeDef {
  let best = UNDERWATER_BIOMES[0];
  let bestD = Infinity;
  for (const b of UNDERWATER_BIOMES) {
    const d = Math.hypot(x - b.x, z - b.z);
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best;
}

// ============================================================================
// 3. TÁM CỔ VẬT & NGỌC TRAI TRI THỨC ĐÁY ĐẠI DƯƠNG (8 DEEP-SEA RELICS)
// ============================================================================

export interface UnderwaterRelicDef {
  id: string;
  emoji: string;
  name: string;
  biomeId: UnderwaterBiomeId;
  x: number;
  z: number;
  rewardCoins: number;
  rewardXp: number;
  accentHex: string;
  knowledgeFact: string;
}

export const UNDERWATER_RELICS: UnderwaterRelicDef[] = [
  {
    id: "relic-black-pearl",
    emoji: "🔮",
    name: "Ngọc Trai Đen Thuật Toán Đệ Quy",
    biomeId: "coral_garden",
    x: -4.0,
    z: 122.5,
    rewardCoins: 35,
    rewardXp: 45,
    accentHex: "#A855F7",
    knowledgeFact:
      "Vỏ ốc anh vũ và nhánh san hô phát triển theo dãy số Fibonacci (1, 1, 2, 3, 5, 8, 13...) — kiệt tác đệ quy của tự nhiên!",
  },
  {
    id: "relic-coral-shader",
    emoji: "💎",
    name: "Tinh Thể San Hô Khúc Xạ Ánh Sáng",
    biomeId: "coral_garden",
    x: 14.0,
    z: 128.0,
    rewardCoins: 30,
    rewardXp: 40,
    accentHex: "#22D3EE",
    knowledgeFact:
      "Vân nắng nhảy múa dưới đáy biển gọi là Caustics — trong đồ họa 3D WebGL ta mô phỏng nó bằng lưới tế bào Voronoi!",
  },
  {
    id: "relic-atlantis-tablet",
    emoji: "📜",
    name: "Bia Đá Cổ Tự Clean-Code Atlantis",
    biomeId: "atlantis_ruins",
    x: 128.0,
    z: 110.0,
    rewardCoins: 45,
    rewardXp: 55,
    accentHex: "#38BDF8",
    knowledgeFact:
      "Kiến trúc phần mềm tốt giống những hàng cột đá Atlantis: chia tầng rõ ràng (UI · Logic · Database) nên đứng vững qua thời gian!",
  },
  {
    id: "relic-poseidon-trident",
    emoji: "🔱",
    name: "Đinh Ba Hải Vương Ba Luồng Song Song",
    biomeId: "atlantis_ruins",
    x: 140.0,
    z: 100.0,
    rewardCoins: 40,
    rewardXp: 50,
    accentHex: "#FACC15",
    knowledgeFact:
      "`Promise.all([a, b, c])` giống 3 mũi Đinh Ba phóng đi song song cùng lúc, giúp tải dữ liệu nhanh gấp 3 lần chạy tuần tự!",
  },
  {
    id: "relic-galleon-compass",
    emoji: "🧭",
    name: "La Bàn Hải Tặc Hệ Nhị Phân",
    biomeId: "sunken_galleon",
    x: -128.0,
    z: 112.0,
    rewardCoins: 40,
    rewardXp: 50,
    accentHex: "#F59E0B",
    knowledgeFact:
      "Tàu biển cổ định vị bằng vĩ độ & kinh độ; trong thế giới 3D, mọi vật thể đều định vị chính xác nhờ bộ tọa độ Vector3 (x, y, z)!",
  },
  {
    id: "relic-sunken-chest",
    emoji: "👑",
    name: "Rương Vàng Galleon Mã Hóa Mở Khóa",
    biomeId: "sunken_galleon",
    x: -118.0,
    z: 122.0,
    rewardCoins: 50,
    rewardXp: 60,
    accentHex: "#FDE047",
    knowledgeFact:
      "Cáp quang biển dưới đáy đại dương truyền 99% lưu lượng Internet toàn cầu bằng tia laser mã hóa HTTPS!",
  },
  {
    id: "relic-biolum-core",
    emoji: "🪼",
    name: "Ngọc Phát Quang Sinh Học Luciferin",
    biomeId: "jellyfish_forest",
    x: 146.0,
    z: -18.0,
    rewardCoins: 35,
    rewardXp: 45,
    accentHex: "#EC4899",
    knowledgeFact:
      "Hơn 75% sinh vật biển sâu tự phát sáng sinh học (Bioluminescence) để giao tiếp — giống thuộc tính `emissive` trong Three.js!",
  },
  {
    id: "relic-nautilus-blackbox",
    emoji: "🔋",
    name: "Lõi Năng Lượng Tàu Ngầm AI Tự Hành",
    biomeId: "nautilus_station",
    x: 12.0,
    z: -128.0,
    rewardCoins: 45,
    rewardXp: 55,
    accentHex: "#10B981",
    knowledgeFact:
      "Dưới đáy biển sâu sóng GPS không xuyên qua được, nên robot lặn biển AUV phải dùng cảm biến Sonar và thị giác máy tính AI!",
  },
];

// ============================================================================
// 4. SÁU SINH VẬT ĐẠI DƯƠNG KHỔNG LỒ ĐỂ QUÉT & CHỤP ẢNH DƯỚI ĐÁY BIỂN
// ============================================================================

export interface UnderwaterMegafaunaDef {
  id: string;
  emoji: string;
  name: string;
  homeX: number;
  homeZ: number;
  orbitRadius: number;
  rewardCoins: number;
  bioFact: string;
}

export const UNDERWATER_MEGAFAUNA: UnderwaterMegafaunaDef[] = [
  {
    id: "mega-blue-whale",
    emoji: "🐋",
    name: "Cá Voi Xanh Đại Dương",
    homeX: -146.0,
    homeZ: -20.0,
    orbitRadius: 14.0,
    rewardCoins: 40,
    bioFact:
      "Sinh vật lớn nhất lịch sử Trái Đất — tiếng hát tần số thấp của Cá Voi Xanh truyền xa hàng trăm km dưới nước!",
  },
  {
    id: "mega-manta-ray",
    emoji: "🐟",
    name: "Cá Đuối Manta Sải Cánh Khổng Lồ",
    homeX: -132.0,
    homeZ: -6.0,
    orbitRadius: 11.0,
    rewardCoins: 30,
    bioFact:
      "Cá Đuối Đại Dương có bộ não lớn nhất trong tất cả các loài cá và sải vây rộng tới 7 mét như chiếc máy bay lượn dưới biển!",
  },
  {
    id: "mega-ancient-turtle",
    emoji: "🐢",
    name: "Rùa Biển Xanh Trăm Tuổi",
    homeX: -8.0,
    homeZ: 118.0,
    orbitRadius: 9.0,
    rewardCoins: 25,
    bioFact:
      "Rùa biển cảm nhận được từ trường Trái Đất để bơi hàng nghìn dặm vẫn quay về đúng bãi biển nơi chúng sinh ra!",
  },
  {
    id: "mega-emperor-jelly",
    emoji: "🪼",
    name: "Sứa Hoàng Đế Pha Lê",
    homeX: 146.0,
    homeZ: -18.0,
    orbitRadius: 8.0,
    rewardCoins: 28,
    bioFact:
      "Sứa tồn tại trước cả khủng long hơn 500 triệu năm và di chuyển siêu tiết kiệm năng lượng bằng phản lực nước!",
  },
  {
    id: "mega-kraken-octopus",
    emoji: "🐙",
    name: "Bạch Tuộc Khổng Lồ 9 Não",
    homeX: -124.0,
    homeZ: 110.0,
    orbitRadius: 7.0,
    rewardCoins: 35,
    bioFact:
      "Bạch tuộc có 1 não trung tâm và 8 cụm thần kinh ở 8 xúc tu — một hệ thống xử lý phân tán (Distributed Computing) ngoài đời thật!",
  },
  {
    id: "mega-sonar-dolphin",
    emoji: "🐬",
    name: "Cá Heo Định Vị Sóng Siêu Âm",
    homeX: 122.0,
    homeZ: 104.0,
    orbitRadius: 10.0,
    rewardCoins: 30,
    bioFact:
      "Cá heo phát xung âm thanh Echo-location để dựng bản đồ 3D vật thể phía trước ngay cả trong làn nước tối!",
  },
];

// ============================================================================
// 5. MẠCH BONG BÓNG KHÍ OXY & ĐỒNG HỒ DƯỠNG KHÍ AN TOÀN THÂN THIỆN
// ============================================================================

export const HYDROTHERMAL_OXYGEN_VENTS: {
  id: string;
  label: string;
  x: number;
  z: number;
}[] = [
  { id: "vent-south-coral", label: "Mạch Khí Oxy Vườn San Hô", x: 4.0, z: 118.0 },
  { id: "vent-east-atlantis", label: "Mạch Khí Oxy Đền Atlantis", x: 122.0, z: 106.0 },
  { id: "vent-west-galleon", label: "Mạch Khí Oxy Tàu Đắm", x: -122.0, z: 106.0 },
  { id: "vent-north-nautilus", label: "Trạm Oxy Ngầm Nautilus", x: 12.0, z: -122.0 },
];

/**
 * Cập nhật % Bình Dưỡng Khí Tuần Hoàn (0..100):
 * - Lặn dưới biển: giảm êm ~1.1%/giây (~90 giây lặn thoải mái).
 * - Bơi qua Mạch Bong Bóng Khí hoặc ở trên mặt nước / trong Tàu Ngầm Kính Cầu Nautilus: tự nạp đầy 100%!
 */
export function stepDivingOxygen(params: {
  currentOxygen: number;
  isDiving: boolean;
  inSubmarine: boolean;
  x: number;
  z: number;
  dt: number;
}): { nextOxygen: number; refilledByVent: boolean; depletedToZero: boolean } {
  const { currentOxygen, isDiving, inSubmarine, x, z, dt } = params;

  if (!isDiving || inSubmarine) {
    return {
      nextOxygen: Math.min(100, currentOxygen + dt * 45),
      refilledByVent: false,
      depletedToZero: false,
    };
  }

  for (const vent of HYDROTHERMAL_OXYGEN_VENTS) {
    if (Math.hypot(x - vent.x, z - vent.z) <= 5.2) {
      return {
        nextOxygen: 100,
        refilledByVent: currentOxygen < 96,
        depletedToZero: false,
      };
    }
  }

  const next = Math.max(0, currentOxygen - dt * 1.1);
  return {
    nextOxygen: next,
    refilledByVent: false,
    depletedToZero: next <= 0.01,
  };
}
