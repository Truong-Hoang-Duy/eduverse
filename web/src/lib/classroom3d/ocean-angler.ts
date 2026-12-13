import { isPositionAtSea } from "./city-fleet";
import type { ZoneBounds } from "./layout";
import { OCEAN_SURFACE_Y, VIETNAM_SEA_ARCHIPELAGOS } from "./ocean-diving";
import { CITY_FISHING_PIERS, SECRET_OFFSHORE_ISLANDS } from "./world-life-upgrades";

// ============================================================================
// 1. HỆ THỐNG 20 BẬC CẦN CÂU (TIER 1 -> TIER 20) & CƯỜNG HÓA NÂNG CẤP (+0 -> +5)
// ============================================================================

export type FishingRodVisualKind =
  | "fishing_rod_wood"
  | "fishing_rod_fiberglass"
  | "fishing_rod_carbon"
  | "fishing_rod_neon"
  | "fishing_rod_mythic";

export interface FishingRodDef {
  id: string;
  tier: number; // 1..20
  name: string;
  emoji: string;
  priceCoins: number;
  maxDurability: number;
  maxWeightKg: number;
  /** Độ mở rộng thanh hồng tâm kéo cá (0..0.60) */
  controlBonus: number;
  /** Giảm thời gian chờ cá cắn câu (0..0.60) */
  biteSpeedBonus: number;
  /** Tăng xác suất gặp cá hiếm & cá nặng kg (0..1.50) */
  luckBonus: number;
  /** Xác suất cơ bản cá xuất hiện đột biến (0.04..0.58) */
  mutationChance: number;
  /** Xác suất câu 1 lượt lên 2 con cá ở các cần bậc cao (0..0.30) */
  doubleCatchChance: number;
  accentHex: string;
  visualKind: FishingRodVisualKind;
  description: string;
}

export const MAX_ROD_UPGRADE_LEVEL = 5;

export const FISHING_RODS_20: FishingRodDef[] = [
  {
    id: "rod-tier-01",
    tier: 1,
    name: "Cần Tre Tân Thủ",
    emoji: "🎋",
    priceCoins: 0,
    maxDurability: 35,
    maxWeightKg: 8,
    controlBonus: 0,
    biteSpeedBonus: 0,
    luckBonus: 0,
    mutationChance: 0.04,
    doubleCatchChance: 0,
    accentHex: "#A3E635",
    visualKind: "fishing_rod_wood",
    description: "Cần tre dẻo dai tặng sẵn trong túi đồ để bắt đầu ra biển câu cá.",
  },
  {
    id: "rod-tier-02",
    tier: 2,
    name: "Cần Gỗ Tần Bì Ven Biển",
    emoji: "🪵",
    priceCoins: 65,
    maxDurability: 48,
    maxWeightKg: 14,
    controlBonus: 0.03,
    biteSpeedBonus: 0.04,
    luckBonus: 0.05,
    mutationChance: 0.05,
    doubleCatchChance: 0,
    accentHex: "#D97706",
    visualKind: "fishing_rod_wood",
    description: "Gỗ tần bì phơi khô chắc tay, thích hợp câu cá chim và cá hồng ven bờ.",
  },
  {
    id: "rod-tier-03",
    tier: 3,
    name: "Cần Trúc Sơn Mài Hội An",
    emoji: "🌿",
    priceCoins: 135,
    maxDurability: 62,
    maxWeightKg: 24,
    controlBonus: 0.06,
    biteSpeedBonus: 0.07,
    luckBonus: 0.09,
    mutationChance: 0.065,
    doubleCatchChance: 0,
    accentHex: "#65A30D",
    visualKind: "fishing_rod_wood",
    description: "Phủ sơn mài chống muối biển, chịu lực kéo mượt hơn hẳn cần tre thường.",
  },
  {
    id: "rod-tier-04",
    tier: 4,
    name: "Cần Sợi Thủy Tinh Coastline",
    emoji: "🎣",
    priceCoins: 230,
    maxDurability: 78,
    maxWeightKg: 38,
    controlBonus: 0.09,
    biteSpeedBonus: 0.1,
    luckBonus: 0.14,
    mutationChance: 0.08,
    doubleCatchChance: 0,
    accentHex: "#38BDF8",
    visualKind: "fishing_rod_fiberglass",
    description: "Thân sợi thủy tinh đàn hồi cao kèm máy cuốn hợp kim nhẹ.",
  },
  {
    id: "rod-tier-05",
    tier: 5,
    name: "Cần Hợp Kim Nhôm Hải Cảng",
    emoji: "⚓",
    priceCoins: 350,
    maxDurability: 94,
    maxWeightKg: 56,
    controlBonus: 0.12,
    biteSpeedBonus: 0.13,
    luckBonus: 0.19,
    mutationChance: 0.095,
    doubleCatchChance: 0,
    accentHex: "#0EA5E9",
    visualKind: "fishing_rod_fiberglass",
    description: "Chuyên trị các đàn cá rạn san hô và tôm hùm bông khỏe sức.",
  },
  {
    id: "rod-tier-06",
    tier: 6,
    name: "Cần Thép Không Gỉ Marina",
    emoji: "⚙️",
    priceCoins: 500,
    maxDurability: 112,
    maxWeightKg: 80,
    controlBonus: 0.15,
    biteSpeedBonus: 0.16,
    luckBonus: 0.24,
    mutationChance: 0.11,
    doubleCatchChance: 0,
    accentHex: "#94A3B8",
    visualKind: "fishing_rod_fiberglass",
    description: "Khoen dẫn sứ chống xoắn cước, sẵn sàng theo tàu ra vùng khơi.",
  },
  {
    id: "rod-tier-07",
    tier: 7,
    name: "Cần Carbon Nano Đen",
    emoji: "🖤",
    priceCoins: 690,
    maxDurability: 132,
    maxWeightKg: 115,
    controlBonus: 0.18,
    biteSpeedBonus: 0.19,
    luckBonus: 0.3,
    mutationChance: 0.13,
    doubleCatchChance: 0,
    accentHex: "#6366F1",
    visualKind: "fishing_rod_carbon",
    description: "Sợi carbon đan chéo siêu nhẹ, bắt đầu kéo được cá ngừ và cá thu lớn.",
  },
  {
    id: "rod-tier-08",
    tier: 8,
    name: "Cần Carbon Turbo X2",
    emoji: "⚡",
    priceCoins: 940,
    maxDurability: 154,
    maxWeightKg: 160,
    controlBonus: 0.21,
    biteSpeedBonus: 0.22,
    luckBonus: 0.36,
    mutationChance: 0.15,
    doubleCatchChance: 0,
    accentHex: "#F59E0B",
    visualKind: "fishing_rod_carbon",
    description: "Máy cuốn tốc độ kép giúp thu dây nhanh và giữ cá lớn ổn định.",
  },
  {
    id: "rod-tier-09",
    tier: 9,
    name: "Cần San Hô Đỏ Trường Sa",
    emoji: "🪸",
    priceCoins: 1250,
    maxDurability: 178,
    maxWeightKg: 220,
    controlBonus: 0.24,
    biteSpeedBonus: 0.25,
    luckBonus: 0.43,
    mutationChance: 0.17,
    doubleCatchChance: 0,
    accentHex: "#F43F5E",
    visualKind: "fishing_rod_carbon",
    description: "Chế tác tinh xảo cho hải trình xa bờ quanh các quần đảo lớn.",
  },
  {
    id: "rod-tier-10",
    tier: 10,
    name: "Cần Thạch Anh Biển Đông",
    emoji: "💠",
    priceCoins: 1650,
    maxDurability: 204,
    maxWeightKg: 300,
    controlBonus: 0.27,
    biteSpeedBonus: 0.28,
    luckBonus: 0.5,
    mutationChance: 0.195,
    doubleCatchChance: 0.04,
    accentHex: "#06B6D4",
    visualKind: "fishing_rod_carbon",
    description: "Mũi cần nhạy sáng cộng hưởng tần số thu hút cá phát sáng sinh học.",
  },
  {
    id: "rod-tier-11",
    tier: 11,
    name: "Cần Titan Biển Sâu",
    emoji: "🛡️",
    priceCoins: 2150,
    maxDurability: 232,
    maxWeightKg: 410,
    controlBonus: 0.3,
    biteSpeedBonus: 0.31,
    luckBonus: 0.58,
    mutationChance: 0.22,
    doubleCatchChance: 0.06,
    accentHex: "#22D3EE",
    visualKind: "fishing_rod_neon",
    description: "Trục Titan chịu áp lực đại dương, chinh phục cá cờ xanh và cá kiếm.",
  },
  {
    id: "rod-tier-12",
    tier: 12,
    name: "Cần Băng Pha Lê Bắc Cực",
    emoji: "❄️",
    priceCoins: 2750,
    maxDurability: 262,
    maxWeightKg: 550,
    controlBonus: 0.33,
    biteSpeedBonus: 0.34,
    luckBonus: 0.66,
    mutationChance: 0.25,
    doubleCatchChance: 0.08,
    accentHex: "#7DD3FC",
    visualKind: "fishing_rod_neon",
    description: "Tỏa hơi lạnh làm dịu cú quẫy của cá lớn, dễ gặp đột biến Pha Lê Băng.",
  },
  {
    id: "rod-tier-13",
    tier: 13,
    name: "Cần Nham Thạch Thủy Nhiệt",
    emoji: "🔥",
    priceCoins: 3450,
    maxDurability: 295,
    maxWeightKg: 730,
    controlBonus: 0.36,
    biteSpeedBonus: 0.37,
    luckBonus: 0.75,
    mutationChance: 0.28,
    doubleCatchChance: 0.1,
    accentHex: "#FB7185",
    visualKind: "fishing_rod_neon",
    description: "Rèn từ khoáng chất miệng núi lửa đáy biển, dây chịu tải cực đại.",
  },
  {
    id: "rod-tier-14",
    tier: 14,
    name: "Cần Điện Từ Neon Cyber",
    emoji: "🔮",
    priceCoins: 4300,
    maxDurability: 330,
    maxWeightKg: 960,
    controlBonus: 0.39,
    biteSpeedBonus: 0.4,
    luckBonus: 0.85,
    mutationChance: 0.31,
    doubleCatchChance: 0.12,
    accentHex: "#A855F7",
    visualKind: "fishing_rod_neon",
    description: "Thân cần phát xung ánh sáng Neon thu hút sinh vật biển sâu phát quang.",
  },
  {
    id: "rod-tier-15",
    tier: 15,
    name: "Cần Ngọc Lục Bảo Long Vương",
    emoji: "🐉",
    priceCoins: 5350,
    maxDurability: 370,
    maxWeightKg: 1300,
    controlBonus: 0.42,
    biteSpeedBonus: 0.43,
    luckBonus: 0.96,
    mutationChance: 0.345,
    doubleCatchChance: 0.15,
    accentHex: "#10B981",
    visualKind: "fishing_rod_mythic",
    description: "Khảm ngọc biển sâu giúp thuần phục mực đại vương và cá mập lớn.",
  },
  {
    id: "rod-tier-16",
    tier: 16,
    name: "Cần Hoàng Kim Thái Dương",
    emoji: "☀️",
    priceCoins: 6650,
    maxDurability: 412,
    maxWeightKg: 1750,
    controlBonus: 0.45,
    biteSpeedBonus: 0.46,
    luckBonus: 1.08,
    mutationChance: 0.38,
    doubleCatchChance: 0.18,
    accentHex: "#FACC15",
    visualKind: "fishing_rod_mythic",
    description: "Ánh vàng rực rỡ tăng mạnh cơ hội câu trúng cá đột biến Hoàng Kim.",
  },
  {
    id: "rod-tier-17",
    tier: 17,
    name: "Cần Lôi Điện Poseidon",
    emoji: "🌩️",
    priceCoins: 8200,
    maxDurability: 458,
    maxWeightKg: 2400,
    controlBonus: 0.48,
    biteSpeedBonus: 0.49,
    luckBonus: 1.2,
    mutationChance: 0.42,
    doubleCatchChance: 0.21,
    accentHex: "#38BDF8",
    visualKind: "fishing_rod_mythic",
    description: "Tích hợp tia sét đại dương dẫn dụ những loài cá đột biến Sấm Sét.",
  },
  {
    id: "rod-tier-18",
    tier: 18,
    name: "Cần Lăng Kính Cầu Vồng",
    emoji: "🌈",
    priceCoins: 10000,
    maxDurability: 508,
    maxWeightKg: 3300,
    controlBonus: 0.52,
    biteSpeedBonus: 0.52,
    luckBonus: 1.32,
    mutationChance: 0.47,
    doubleCatchChance: 0.24,
    accentHex: "#EC4899",
    visualKind: "fishing_rod_mythic",
    description: "Tán sắc 7 màu trên sóng nước, gia tăng đột biến Cầu Vồng Rainbow!",
  },
  {
    id: "rod-tier-19",
    tier: 19,
    name: "Cần Hố Đen Vực Thẳm Mariana",
    emoji: "🌀",
    priceCoins: 12300,
    maxDurability: 562,
    maxWeightKg: 4600,
    controlBonus: 0.56,
    biteSpeedBonus: 0.56,
    luckBonus: 1.42,
    mutationChance: 0.52,
    doubleCatchChance: 0.27,
    accentHex: "#8B5CF6",
    visualKind: "fishing_rod_mythic",
    description: "Lực kéo siêu trọng trường kéo thẳng quái thú đáy đại dương sâu nhất.",
  },
  {
    id: "rod-tier-20",
    tier: 20,
    name: "Cần Thần Hải Vương Tinh Hà",
    emoji: "👑",
    priceCoins: 15200,
    maxDurability: 630,
    maxWeightKg: 7500,
    controlBonus: 0.6,
    biteSpeedBonus: 0.6,
    luckBonus: 1.55,
    mutationChance: 0.58,
    doubleCatchChance: 0.32,
    accentHex: "#FDE047",
    visualKind: "fishing_rod_mythic",
    description: "Tuyệt đỉnh Bậc 20! Tinh hoa đại dương hội tụ, săn cá Tinh Hà & Rainbow khổng lồ.",
  },
];

export const FISHING_ROD_BY_ID: Record<string, FishingRodDef> = Object.fromEntries(
  FISHING_RODS_20.map((rod) => [rod.id, rod])
);

export interface EffectiveRodStats {
  maxDurability: number;
  maxWeightKg: number;
  controlBonus: number;
  biteSpeedBonus: number;
  luckBonus: number;
  mutationChance: number;
  doubleCatchChance: number;
}

/** Tính chỉ số thực tế của cần sau khi cộng cấp cường hóa (+0 -> +5). */
export function computeEffectiveRodStats(
  rod: FishingRodDef,
  upgradeLevel: number
): EffectiveRodStats {
  const lv = Math.max(0, Math.min(MAX_ROD_UPGRADE_LEVEL, Math.floor(upgradeLevel)));
  return {
    maxDurability: Math.round(rod.maxDurability * (1 + lv * 0.12)),
    maxWeightKg: Math.round(rod.maxWeightKg * (1 + lv * 0.15)),
    controlBonus: Math.min(0.75, rod.controlBonus + lv * 0.025),
    biteSpeedBonus: Math.min(0.75, rod.biteSpeedBonus + lv * 0.025),
    luckBonus: rod.luckBonus + lv * 0.08,
    mutationChance: Math.min(0.85, rod.mutationChance + lv * 0.035),
    doubleCatchChance: Math.min(0.5, rod.doubleCatchChance + lv * 0.02),
  };
}

/** Chi phí nâng cấp cần từ cấp `currentLevel` lên `currentLevel + 1`. */
export function computeRodUpgradeCost(
  rod: FishingRodDef,
  currentLevel: number
): number | null {
  if (currentLevel >= MAX_ROD_UPGRADE_LEVEL) return null;
  const base = Math.max(40, rod.priceCoins);
  return Math.round(base * (0.28 + currentLevel * 0.18));
}

/** Chi phí sửa đầy độ bền (Cần Tre Bậc 1 sửa miễn phí 0 Xu để không bao giờ bị kẹt). */
export function computeRodRepairCost(
  rod: FishingRodDef,
  currentDurability: number,
  maxDurability: number
): number {
  if (currentDurability >= maxDurability || rod.priceCoins === 0) return 0;
  const missingRatio = Math.max(
    0,
    Math.min(1, (maxDurability - currentDurability) / Math.max(1, maxDurability))
  );
  return Math.max(5, Math.round(rod.priceCoins * 0.14 * missingRatio));
}

// ============================================================================
// 2. HỆ THỐNG 5 LOẠI MỒI CÂU (BAITS)
// ============================================================================

export type FishingBaitId =
  | "crumb"
  | "earthworm"
  | "shrimp_fresh"
  | "squid_lure"
  | "rainbow_pearl";

export interface FishingBaitDef {
  id: FishingBaitId;
  name: string;
  emoji: string;
  unitPriceCoins: number;
  packCount: number;
  packPriceCoins: number;
  infiniteFree?: boolean;
  biteSpeedBonus: number;
  luckBonus: number;
  mutationBonus: number;
  favoredMutation?: FishMutationId;
  accentHex: string;
  description: string;
}

export const FISHING_BAITS: FishingBaitDef[] = [
  {
    id: "crumb",
    name: "Mồi Cám Gạo",
    emoji: "🌾",
    unitPriceCoins: 0,
    packCount: 1,
    packPriceCoins: 0,
    infiniteFree: true,
    biteSpeedBonus: 0,
    luckBonus: 0,
    mutationBonus: 0,
    accentHex: "#E2E8F0",
    description: "Luôn có sẵn miễn phí vô hạn trong túi để câu cá nhỏ ven bờ.",
  },
  {
    id: "earthworm",
    name: "Mồi Giun Đỏ",
    emoji: "🪱",
    unitPriceCoins: 4,
    packCount: 10,
    packPriceCoins: 36,
    biteSpeedBonus: 0.12,
    luckBonus: 0.15,
    mutationBonus: 0.03,
    accentHex: "#FB7185",
    description: "Cá đớp mồi nhanh hơn +12%, nhạy với cá ven bờ & cầu cảng.",
  },
  {
    id: "shrimp_fresh",
    name: "Mồi Tôm Biển Tươi",
    emoji: "🦐",
    unitPriceCoins: 12,
    packCount: 10,
    packPriceCoins: 108,
    biteSpeedBonus: 0.2,
    luckBonus: 0.32,
    mutationBonus: 0.07,
    accentHex: "#F97316",
    description: "Món khoái khẩu của cá mú, cá hồng rạn san hô và cá thu ngoài khơi.",
  },
  {
    id: "squid_lure",
    name: "Mồi Mực Phát Quang",
    emoji: "🦑",
    unitPriceCoins: 28,
    packCount: 10,
    packPriceCoins: 250,
    biteSpeedBonus: 0.28,
    luckBonus: 0.58,
    mutationBonus: 0.15,
    favoredMutation: "bioluminescent",
    accentHex: "#22D3EE",
    description: "Tỏa ánh sáng xanh dưới biển sâu, dễ dụ cá lớn & cá Đột biến Phát Sáng!",
  },
  {
    id: "rainbow_pearl",
    name: "Mồi Ngọc Trai Cầu Vồng",
    emoji: "🌈",
    unitPriceCoins: 65,
    packCount: 5,
    packPriceCoins: 295,
    biteSpeedBonus: 0.36,
    luckBonus: 0.92,
    mutationBonus: 0.28,
    favoredMutation: "rainbow",
    accentHex: "#EC4899",
    description: "Mồi thượng hạng thu hút cá huyền thoại cùng đột biến Rainbow & Tinh Hà!",
  },
];

export const FISHING_BAIT_BY_ID: Record<FishingBaitId, FishingBaitDef> =
  Object.fromEntries(FISHING_BAITS.map((b) => [b.id, b])) as Record<
    FishingBaitId,
    FishingBaitDef
  >;

// ============================================================================
// 3. HỆ THỐNG 9 ĐỘT BIẾN CÁ (MUTATIONS: PHÁT SÁNG, RAINBOW, HOÀNG KIM, TINH HÀ...)
// ============================================================================

export type FishMutationId =
  | "normal"
  | "silver"
  | "albino"
  | "bioluminescent"
  | "crystal"
  | "golden"
  | "electric"
  | "rainbow"
  | "cosmic";

export interface FishMutationDef {
  id: FishMutationId;
  name: string;
  shortBadge: string;
  emoji: string;
  priceMultiplier: number;
  weightRollWeight: number;
  badgeClass: string;
  glowHex: string;
  isRainbow?: boolean;
}

export const FISH_MUTATIONS: FishMutationDef[] = [
  {
    id: "normal",
    name: "Tự Nhiên",
    shortBadge: "",
    emoji: "",
    priceMultiplier: 1.0,
    weightRollWeight: 0,
    badgeClass: "bg-slate-500/20 text-slate-200 border-slate-400/30",
    glowHex: "#94A3B8",
  },
  {
    id: "silver",
    name: "Vảy Bạc Lấp Lánh",
    shortBadge: "✨ Vảy Bạc",
    emoji: "✨",
    priceMultiplier: 1.45,
    weightRollWeight: 28,
    badgeClass: "bg-slate-200/20 text-white border-slate-200/60",
    glowHex: "#E2E8F0",
  },
  {
    id: "albino",
    name: "Bạch Tạng Ngọc Trai",
    shortBadge: "🤍 Bạch Tạng",
    emoji: "🤍",
    priceMultiplier: 1.85,
    weightRollWeight: 22,
    badgeClass: "bg-rose-100/20 text-rose-100 border-rose-200/60",
    glowHex: "#FFE4E6",
  },
  {
    id: "bioluminescent",
    name: "Phát Sáng Neon",
    shortBadge: "🧪 Phát Sáng",
    emoji: "🧪",
    priceMultiplier: 2.4,
    weightRollWeight: 18,
    badgeClass:
      "bg-cyan-400/25 text-cyan-200 border-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.45)]",
    glowHex: "#22D3EE",
  },
  {
    id: "crystal",
    name: "Pha Lê Băng",
    shortBadge: "❄️ Pha Lê",
    emoji: "❄️",
    priceMultiplier: 3.0,
    weightRollWeight: 13,
    badgeClass:
      "bg-sky-400/25 text-sky-100 border-sky-200 shadow-[0_0_12px_rgba(125,211,252,0.45)]",
    glowHex: "#7DD3FC",
  },
  {
    id: "golden",
    name: "Hoàng Kim Rực Rỡ",
    shortBadge: "🌟 Hoàng Kim",
    emoji: "🌟",
    priceMultiplier: 3.8,
    weightRollWeight: 9,
    badgeClass:
      "bg-amber-400/30 text-amber-100 border-amber-300 shadow-[0_0_14px_rgba(250,204,21,0.5)]",
    glowHex: "#FACC15",
  },
  {
    id: "electric",
    name: "Lôi Điện Sấm Sét",
    shortBadge: "⚡ Sấm Sét",
    emoji: "⚡",
    priceMultiplier: 4.8,
    weightRollWeight: 5.5,
    badgeClass:
      "bg-indigo-500/35 text-cyan-100 border-cyan-300 shadow-[0_0_15px_rgba(56,189,248,0.55)]",
    glowHex: "#38BDF8",
  },
  {
    id: "rainbow",
    name: "Cầu Vồng Rainbow",
    shortBadge: "🌈 RAINBOW",
    emoji: "🌈",
    priceMultiplier: 6.8,
    weightRollWeight: 3.2,
    badgeClass:
      "bg-gradient-to-r from-rose-500/45 via-amber-400/45 to-cyan-400/45 text-white border-pink-300 shadow-[0_0_18px_rgba(236,72,153,0.65)]",
    glowHex: "#EC4899",
    isRainbow: true,
  },
  {
    id: "cosmic",
    name: "Tinh Hà Vũ Trụ",
    shortBadge: "🌌 TINH HÀ",
    emoji: "🌌",
    priceMultiplier: 10.0,
    weightRollWeight: 1.3,
    badgeClass:
      "bg-gradient-to-r from-violet-600/50 via-fuchsia-500/50 to-cyan-400/50 text-amber-100 border-amber-300 shadow-[0_0_20px_rgba(168,85,247,0.75)]",
    glowHex: "#A855F7",
    isRainbow: true,
  },
];

export const FISH_MUTATION_BY_ID: Record<FishMutationId, FishMutationDef> =
  Object.fromEntries(FISH_MUTATIONS.map((m) => [m.id, m])) as Record<
    FishMutationId,
    FishMutationDef
  >;

// ============================================================================
// 4. DANH MỤC 28 LOÀI CÁ & SINH VẬT BIỂN NGOÀI ĐỜI THẬT (4 VÙNG NƯỚC)
// ============================================================================

export type FishHabitatZone = "coastal" | "reef" | "offshore" | "abyss";
export type RealFishRarity = "common" | "uncommon" | "rare" | "epic" | "mythic";

export interface RealWorldFishSpecies {
  id: string;
  name: string;
  emoji: string;
  habitat: FishHabitatZone;
  rarity: RealFishRarity;
  minWeightKg: number;
  maxWeightKg: number;
  baseCoins: number;
  bodyHex: string;
  realFact: string;
}

export const HABITAT_LABELS: Record<FishHabitatZone, string> = {
  coastal: "🏖️ Ven Bờ & Cầu Cảng",
  reef: "🪸 Rạn San Hô",
  offshore: "⛵ Vùng Biển Khơi Xa",
  abyss: "🌊 Đại Dương Sâu & Quần Đảo",
};

export const RARITY_META: Record<
  RealFishRarity,
  { label: string; short: string; badgeClass: string; borderClass: string }
> = {
  common: {
    label: "Phổ biến",
    short: "Phổ biến",
    badgeClass: "bg-slate-500/25 text-slate-200 border-slate-400/40",
    borderClass: "border-slate-400/35",
  },
  uncommon: {
    label: "Khá hiếm",
    short: "Khá hiếm",
    badgeClass: "bg-emerald-500/25 text-emerald-200 border-emerald-400/45",
    borderClass: "border-emerald-400/45",
  },
  rare: {
    label: "Quý hiếm",
    short: "Hiếm",
    badgeClass: "bg-sky-500/25 text-sky-200 border-sky-400/50",
    borderClass: "border-sky-400/50",
  },
  epic: {
    label: "Sử thi",
    short: "Sử thi",
    badgeClass: "bg-fuchsia-500/25 text-fuchsia-200 border-fuchsia-400/55",
    borderClass: "border-fuchsia-400/55",
  },
  mythic: {
    label: "Huyền thoại biển",
    short: "Huyền thoại",
    badgeClass: "bg-amber-500/30 text-amber-200 border-amber-300",
    borderClass: "border-amber-300/75",
  },
};

export const REAL_WORLD_FISH_SPECIES: RealWorldFishSpecies[] = [
  // --- 1) VEN BỜ & CẦU CẢNG (COASTAL) ---
  {
    id: "herring",
    name: "Cá Trích Biển",
    emoji: "🐟",
    habitat: "coastal",
    rarity: "common",
    minWeightKg: 0.2,
    maxWeightKg: 0.65,
    baseCoins: 10,
    bodyHex: "#94A3B8",
    realFact: "Bơi theo đàn hàng vạn con sát mặt biển, vảy bạc phản chiếu ánh nắng.",
  },
  {
    id: "scad",
    name: "Cá Nục Xanh",
    emoji: "🐟",
    habitat: "coastal",
    rarity: "common",
    minWeightKg: 0.3,
    maxWeightKg: 0.95,
    baseCoins: 12,
    bodyHex: "#38BDF8",
    realFact: "Loài cá biển quen thuộc dọc bờ biển miền Trung Việt Nam, bơi rất nhanh.",
  },
  {
    id: "sand_goby",
    name: "Cá Bống Cát",
    emoji: "🐟",
    habitat: "coastal",
    rarity: "common",
    minWeightKg: 0.15,
    maxWeightKg: 0.45,
    baseCoins: 11,
    bodyHex: "#D6D3D1",
    realFact: "Thường ẩn mình trên nền cát vàng nông gần bãi tắm và chân cầu gỗ.",
  },
  {
    id: "mullet",
    name: "Cá Đối Bạc",
    emoji: "🐟",
    habitat: "coastal",
    rarity: "common",
    minWeightKg: 0.5,
    maxWeightKg: 1.8,
    baseCoins: 15,
    bodyHex: "#CBD5E1",
    realFact: "Hay búng mình nhảy vọt khỏi mặt nước vào buổi sáng sớm ở cửa vịnh.",
  },
  {
    id: "sea_bass",
    name: "Cá Vược Biển (Cá Chẽm)",
    emoji: "🐟",
    habitat: "coastal",
    rarity: "uncommon",
    minWeightKg: 1.2,
    maxWeightKg: 5.5,
    baseCoins: 24,
    bodyHex: "#64748B",
    realFact: "Săn mồi khỏe ở vùng ghềnh đá ven bờ, lực giật cần rất đầm tay.",
  },
  {
    id: "white_pomfret",
    name: "Cá Chim Trắng Biển",
    emoji: "🐠",
    habitat: "coastal",
    rarity: "uncommon",
    minWeightKg: 0.8,
    maxWeightKg: 2.8,
    baseCoins: 26,
    bodyHex: "#E2E8F0",
    realFact: "Thân dẹt hình thoi óng ánh bạc, bơi lượn nhịp nhàng gần các bến cảng.",
  },
  {
    id: "yellowfin_seabream",
    name: "Cá Tráp Vây Vàng",
    emoji: "🐠",
    habitat: "coastal",
    rarity: "rare",
    minWeightKg: 1.1,
    maxWeightKg: 3.8,
    baseCoins: 38,
    bodyHex: "#FACC15",
    realFact: "Hàm răng khỏe chuyên nghiền vỏ sò ốc quanh kè đá chắn sóng.",
  },

  // --- 2) RẠN SAN HÔ (REEF) ---
  {
    id: "clownfish",
    name: "Cá Hề Hải Quỳ",
    emoji: "🐠",
    habitat: "reef",
    rarity: "common",
    minWeightKg: 0.12,
    maxWeightKg: 0.35,
    baseCoins: 16,
    bodyHex: "#F97316",
    realFact: "Sống cộng sinh giữa các xúc tu hải quỳ nhờ lớp chất nhầy bảo vệ đặc biệt.",
  },
  {
    id: "blue_tang",
    name: "Cá Đuôi Gai Xanh",
    emoji: "🐠",
    habitat: "reef",
    rarity: "uncommon",
    minWeightKg: 0.35,
    maxWeightKg: 0.9,
    baseCoins: 25,
    bodyHex: "#2563EB",
    realFact: "Màu xanh lam rực rỡ kết hợp đuôi vàng tươi, chuyên ăn tảo trên rạn san hô.",
  },
  {
    id: "butterflyfish",
    name: "Cá Bướm Vàng San Hô",
    emoji: "🐠",
    habitat: "reef",
    rarity: "uncommon",
    minWeightKg: 0.25,
    maxWeightKg: 0.75,
    baseCoins: 24,
    bodyHex: "#FDE047",
    realFact: "Bơi theo cặp đôi khăng khít len lỏi qua những tán san hô sừng hươu.",
  },
  {
    id: "porcupine_puffer",
    name: "Cá Nóc Nhím Biển",
    emoji: "🐡",
    habitat: "reef",
    rarity: "uncommon",
    minWeightKg: 0.9,
    maxWeightKg: 2.9,
    baseCoins: 30,
    bodyHex: "#FBBF24",
    realFact: "Khi giật mình có thể hút nước phồng tròn cơ thể dựng đứng hàng trăm gai nhỏ.",
  },
  {
    id: "red_snapper",
    name: "Cá Hồng Đỏ Đại Dương",
    emoji: "🐟",
    habitat: "reef",
    rarity: "rare",
    minWeightKg: 2.2,
    maxWeightKg: 8.5,
    baseCoins: 46,
    bodyHex: "#EF4444",
    realFact: "Lớp vảy đỏ hồng tươi sáng nổi bật, sống thành đàn quanh thềm san hô sâu.",
  },
  {
    id: "coral_grouper",
    name: "Cá Mú Sao Đỏ",
    emoji: "🐟",
    habitat: "reef",
    rarity: "rare",
    minWeightKg: 3.5,
    maxWeightKg: 15.0,
    baseCoins: 58,
    bodyHex: "#DC2626",
    realFact: "Thân đỏ điểm hàng trăm chấm xanh lam lấp lánh như bầu trời sao.",
  },
  {
    id: "spiny_lobster",
    name: "Tôm Hùm Bông Biển Đông",
    emoji: "🦞",
    habitat: "reef",
    rarity: "epic",
    minWeightKg: 1.5,
    maxWeightKg: 4.8,
    baseCoins: 88,
    bodyHex: "#10B981",
    realFact: "Đặc sản quý của vùng đảo Lý Sơn, Phú Quốc với đôi râu dài khỏe mạnh.",
  },

  // --- 3) VÙNG BIỂN KHƠI XA (OFFSHORE) ---
  {
    id: "spanish_mackerel",
    name: "Cá Thu Ngừa Đại Dương",
    emoji: "🐟",
    habitat: "offshore",
    rarity: "uncommon",
    minWeightKg: 4.0,
    maxWeightKg: 16.0,
    baseCoins: 44,
    bodyHex: "#0284C7",
    realFact: "Thân thuôn khí động học giúp lao đi với vận tốc hơn 50 km/h trên mặt biển.",
  },
  {
    id: "mahi_mahi",
    name: "Cá Dũa Vàng (Mahi-Mahi)",
    emoji: "🐠",
    habitat: "offshore",
    rarity: "rare",
    minWeightKg: 7.0,
    maxWeightKg: 24.0,
    baseCoins: 68,
    bodyHex: "#84CC16",
    realFact: "Sắc xanh ngọc pha vàng kim rực rỡ nhất trong các loài cá săn mồi tầng mặt.",
  },
  {
    id: "yellowfin_tuna",
    name: "Cá Ngừ Vây Vàng",
    emoji: "🐟",
    habitat: "offshore",
    rarity: "rare",
    minWeightKg: 22.0,
    maxWeightKg: 85.0,
    baseCoins: 86,
    bodyHex: "#1D4ED8",
    realFact: "Chiến binh viễn dương không ngừng bơi hàng nghìn hải lý ngoài Biển Đông.",
  },
  {
    id: "swordfish",
    name: "Cá Kiếm Đại Dương",
    emoji: "🗡️",
    habitat: "offshore",
    rarity: "epic",
    minWeightKg: 55.0,
    maxWeightKg: 240.0,
    baseCoins: 135,
    bodyHex: "#0EA5E9",
    realFact: "Chiếc mỏ dài sắc như lưỡi kiếm giúp rẽ nước đạt tốc độ gần 90 km/h!",
  },
  {
    id: "blue_marlin",
    name: "Cá Cờ Xanh Marlin",
    emoji: "🐟",
    habitat: "offshore",
    rarity: "epic",
    minWeightKg: 65.0,
    maxWeightKg: 290.0,
    baseCoins: 150,
    bodyHex: "#2563EB",
    realFact: "Thử thách danh giá của mọi cần thủ với những cú tung mình nhảy cao trên sóng.",
  },
  {
    id: "manta_ray",
    name: "Cá Đuối Manta Khổng Lồ",
    emoji: "🐋",
    habitat: "offshore",
    rarity: "epic",
    minWeightKg: 90.0,
    maxWeightKg: 360.0,
    baseCoins: 165,
    bodyHex: "#334155",
    realFact: "Sải vây rộng tới 5–7 mét lướt êm như cánh chim khổng lồ giữa đại dương.",
  },
  {
    id: "ocean_sunfish",
    name: "Cá Mặt Trăng Mola",
    emoji: "🌕",
    habitat: "offshore",
    rarity: "mythic",
    minWeightKg: 150.0,
    maxWeightKg: 680.0,
    baseCoins: 230,
    bodyHex: "#94A3B8",
    realFact: "Loài cá xương nặng bậc nhất hành tinh, thường nổi lên phơi nắng trên mặt biển.",
  },

  // --- 4) ĐẠI DƯƠNG SÂU & QUẦN ĐẢO XA (ABYSS / ARCHIPELAGOS) ---
  {
    id: "anglerfish",
    name: "Cá Đèn Lồng Vực Thẳm",
    emoji: "🏮",
    habitat: "abyss",
    rarity: "rare",
    minWeightKg: 3.0,
    maxWeightKg: 11.0,
    baseCoins: 98,
    bodyHex: "#38BDF8",
    realFact: "Có chiếc râu phát quang sinh học tự nhiên đung đưa như ngọn đèn dưới đáy tối.",
  },
  {
    id: "bluefin_tuna",
    name: "Cá Ngừ Vây Xanh Khổng Lồ",
    emoji: "🐟",
    habitat: "abyss",
    rarity: "epic",
    minWeightKg: 120.0,
    maxWeightKg: 460.0,
    baseCoins: 195,
    bodyHex: "#1E3A8A",
    realFact: "Vua của họ cá ngừ đại dương với sức bền và giá trị cao bậc nhất thế giới.",
  },
  {
    id: "hammerhead_shark",
    name: "Cá Nhám Búa Đại Dương",
    emoji: "🦈",
    habitat: "abyss",
    rarity: "epic",
    minWeightKg: 85.0,
    maxWeightKg: 310.0,
    baseCoins: 185,
    bodyHex: "#475569",
    realFact: "Chiếc đầu hình chữ T giúp mở rộng tầm nhìn 360 độ và dò điện trường cực nhạy.",
  },
  {
    id: "coelacanth",
    name: "Cá Vây Tay Cổ Đại",
    emoji: "🐟",
    habitat: "abyss",
    rarity: "mythic",
    minWeightKg: 28.0,
    maxWeightKg: 95.0,
    baseCoins: 280,
    bodyHex: "#1E40AF",
    realFact: "Hóa thạch sống tồn tại hơn 400 triệu năm ở các hang đá ngầm đại dương sâu!",
  },
  {
    id: "giant_squid",
    name: "Mực Đại Vương Khổng Lồ",
    emoji: "🦑",
    habitat: "abyss",
    rarity: "mythic",
    minWeightKg: 110.0,
    maxWeightKg: 420.0,
    baseCoins: 310,
    bodyHex: "#E11D48",
    realFact: "Sinh vật huyền bí dưới tầng nước sâu với đôi mắt lớn bằng quả bóng rổ.",
  },
  {
    id: "oarfish",
    name: "Cá Hoàng Đế (Cá Mái Chèo)",
    emoji: "🐉",
    habitat: "abyss",
    rarity: "mythic",
    minWeightKg: 130.0,
    maxWeightKg: 480.0,
    baseCoins: 350,
    bodyHex: "#F43F5E",
    realFact: "Thân bạc dài lấp lánh tới 8–11 mét cùng mào đỏ rực như rồng biển ngoài đời thật.",
  },
  {
    id: "whale_shark",
    name: "Cá Nhám Voi Sao Trời",
    emoji: "🐋",
    habitat: "abyss",
    rarity: "mythic",
    minWeightKg: 850.0,
    maxWeightKg: 4200.0,
    baseCoins: 460,
    bodyHex: "#0F172A",
    realFact: "Loài cá lớn nhất thế giới hiền hòa với lưng lốm đốm trắng tựa dải ngân hà!",
  },
];

export const REAL_FISH_BY_ID: Record<string, RealWorldFishSpecies> =
  Object.fromEntries(REAL_WORLD_FISH_SPECIES.map((f) => [f.id, f]));

// ============================================================================
// 5. GIỎ CÁ, TÚI ĐỒ NGƯ THỦ (ANGLER STATE) & LƯU TRỮ BỀN VỮNG
// ============================================================================

export interface CaughtFishItem {
  uid: string;
  speciesId: string;
  mutationId: FishMutationId;
  weightKg: number;
  sellCoins: number;
  caughtAt: number;
  locked?: boolean;
}

export interface OwnedRodState {
  upgradeLevel: number; // 0..5
  durability: number;
}

export interface AnglerInventoryState {
  equippedRodId: string;
  rodEquippedInHand: boolean;
  selectedBaitId: FishingBaitId;
  ownedRods: Record<string, OwnedRodState>;
  baits: Record<FishingBaitId, number>;
  fishBasket: CaughtFishItem[];
  discoveredSpeciesIds: string[];
  discoveredMutations: FishMutationId[];
  bestWeightBySpecies: Record<string, number>;
  totalFishCaught: number;
  totalCoinsEarnedFromFish: number;
}

export const HARBOR_TACKLE_SHOP_POS = {
  x: -5.5,
  z: 88.5,
  radius: 8.5,
  harborSellBonusMultiplier: 1.15,
};

export function createInitialAnglerInventory(): AnglerInventoryState {
  const starterRod = FISHING_RODS_20[0];
  return {
    equippedRodId: starterRod.id,
    rodEquippedInHand: false,
    selectedBaitId: "earthworm",
    ownedRods: {
      [starterRod.id]: {
        upgradeLevel: 0,
        durability: starterRod.maxDurability,
      },
    },
    baits: {
      crumb: 999,
      earthworm: 15,
      shrimp_fresh: 3,
      squid_lure: 0,
      rainbow_pearl: 0,
    },
    fishBasket: [],
    discoveredSpeciesIds: [],
    discoveredMutations: [],
    bestWeightBySpecies: {},
    totalFishCaught: 0,
    totalCoinsEarnedFromFish: 0,
  };
}

export function sanitizeAnglerInventory(raw: unknown): AnglerInventoryState {
  const fallback = createInitialAnglerInventory();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fallback;
  const obj = raw as Partial<AnglerInventoryState>;

  const ownedRods: Record<string, OwnedRodState> = { ...fallback.ownedRods };
  if (obj.ownedRods && typeof obj.ownedRods === "object") {
    for (const [rodId, st] of Object.entries(obj.ownedRods)) {
      const def = FISHING_ROD_BY_ID[rodId];
      if (!def || !st || typeof st !== "object") continue;
      const lv = Math.max(
        0,
        Math.min(MAX_ROD_UPGRADE_LEVEL, Math.floor(Number(st.upgradeLevel) || 0))
      );
      const eff = computeEffectiveRodStats(def, lv);
      const dur = Math.max(
        0,
        Math.min(
          eff.maxDurability,
          Number.isFinite(st.durability) ? Math.floor(st.durability) : eff.maxDurability
        )
      );
      ownedRods[rodId] = { upgradeLevel: lv, durability: dur };
    }
  }

  const equippedRodId =
    typeof obj.equippedRodId === "string" && ownedRods[obj.equippedRodId]
      ? obj.equippedRodId
      : fallback.equippedRodId;

  const baits: Record<FishingBaitId, number> = { ...fallback.baits };
  if (obj.baits && typeof obj.baits === "object") {
    for (const b of FISHING_BAITS) {
      if (b.infiniteFree) {
        baits[b.id] = 999;
      } else {
        const rawCount = (obj.baits as Record<string, unknown>)[b.id];
        if (typeof rawCount === "number" && Number.isFinite(rawCount)) {
          baits[b.id] = Math.max(0, Math.floor(rawCount));
        }
      }
    }
  }

  const selectedBaitId: FishingBaitId =
    typeof obj.selectedBaitId === "string" &&
    obj.selectedBaitId in FISHING_BAIT_BY_ID &&
    (FISHING_BAIT_BY_ID[obj.selectedBaitId as FishingBaitId].infiniteFree ||
      baits[obj.selectedBaitId as FishingBaitId] > 0)
      ? (obj.selectedBaitId as FishingBaitId)
      : baits.earthworm > 0
        ? "earthworm"
        : "crumb";

  const fishBasket: CaughtFishItem[] = Array.isArray(obj.fishBasket)
    ? obj.fishBasket
        .filter(
          (item): item is CaughtFishItem =>
            Boolean(item) &&
            typeof item === "object" &&
            typeof item.uid === "string" &&
            typeof item.speciesId === "string" &&
            Boolean(REAL_FISH_BY_ID[item.speciesId]) &&
            typeof item.mutationId === "string" &&
            item.mutationId in FISH_MUTATION_BY_ID &&
            typeof item.weightKg === "number" &&
            typeof item.sellCoins === "number"
        )
        .slice(0, 250)
    : [];

  return {
    equippedRodId,
    rodEquippedInHand: Boolean(obj.rodEquippedInHand),
    selectedBaitId,
    ownedRods,
    baits,
    fishBasket,
    discoveredSpeciesIds: Array.isArray(obj.discoveredSpeciesIds)
      ? obj.discoveredSpeciesIds.filter((s): s is string => typeof s === "string")
      : [],
    discoveredMutations: Array.isArray(obj.discoveredMutations)
      ? obj.discoveredMutations.filter(
          (m): m is FishMutationId =>
            typeof m === "string" && m in FISH_MUTATION_BY_ID
        )
      : [],
    bestWeightBySpecies:
      obj.bestWeightBySpecies && typeof obj.bestWeightBySpecies === "object"
        ? (obj.bestWeightBySpecies as Record<string, number>)
        : {},
    totalFishCaught: Math.max(0, Math.floor(Number(obj.totalFishCaught) || 0)),
    totalCoinsEarnedFromFish: Math.max(
      0,
      Math.floor(Number(obj.totalCoinsEarnedFromFish) || 0)
    ),
  };
}

/** Chuyển cây cần đang cầm thành `FishingRodVisualKind` để Avatar3D hiển thị 3D! */
export function getRodHeldPropKind(
  angler: AnglerInventoryState
): FishingRodVisualKind | null {
  if (!angler.rodEquippedInHand) return null;
  const rod = FISHING_ROD_BY_ID[angler.equippedRodId] ?? FISHING_RODS_20[0];
  return rod.visualKind;
}

/** Kiểm tra người chơi có đang đứng cạnh Quầy Hải Sản Bến Cảng để nhận thưởng +15% giá bán cá không. */
export function isNearHarborTackleShop(x: number, z: number): boolean {
  if (
    Math.hypot(x - HARBOR_TACKLE_SHOP_POS.x, z - HARBOR_TACKLE_SHOP_POS.z) <=
    HARBOR_TACKLE_SHOP_POS.radius
  ) {
    return true;
  }
  return CITY_FISHING_PIERS.some((p) => Math.hypot(x - p.x, z - p.z) <= 7.5);
}

// ============================================================================
// 6. ĐỊNH VỊ MẶT NƯỚC QUĂNG CẦN & THUẬT TOÁN QUAY CÁ + ĐỘT BIẾN
// ============================================================================

export interface FishingWaterContext {
  canCast: boolean;
  habitat: FishHabitatZone;
  spotLabel: string;
  bobberX: number;
  bobberY: number;
  bobberZ: number;
}

/**
 * Kiểm tra vị trí hiện tại của người chơi có thể quăng cần xuống nước hay không:
 * - Đang đứng sát bãi cát bờ biển 4 phía, trên 3 Cầu Cảng, bờ các Đảo Kho báu / Hoàng Sa / Trường Sa
 * - Hoặc đang lái / ngồi trên Tàu, Ca nô, Thuyền buồm, Du thuyền ngoài đại dương!
 */
export function detectFishingWaterContext(params: {
  x: number;
  z: number;
  yaw: number;
  islandBounds: ZoneBounds;
  isOnBoatOrSea?: boolean;
  isDiving?: boolean;
}): FishingWaterContext {
  const { x, z, yaw, islandBounds, isOnBoatOrSea = false, isDiving = false } = params;

  if (isDiving) {
    return {
      canCast: false,
      habitat: "coastal",
      spotLabel: "Đang lặn dưới nước",
      bobberX: x,
      bobberY: OCEAN_SURFACE_Y,
      bobberZ: z,
    };
  }

  const castDist = 6.2;
  const fwdX = x + Math.sin(yaw) * castDist;
  const fwdZ = z + Math.cos(yaw) * castDist;

  // 1) Gần 3 Cầu cảng câu cá
  for (const pier of CITY_FISHING_PIERS) {
    if (Math.hypot(x - pier.x, z - pier.z) <= 8.0) {
      return {
        canCast: true,
        habitat: "reef",
        spotLabel: pier.label,
        bobberX: pier.waterX,
        bobberY: OCEAN_SURFACE_Y + 0.06,
        bobberZ: pier.waterZ,
      };
    }
  }

  // 2) Quanh 6 Quần đảo & Hải đảo Việt Nam (Hoàng Sa, Trường Sa, DK1, Lý Sơn, Côn Đảo, Phú Quốc)
  for (const arch of VIETNAM_SEA_ARCHIPELAGOS) {
    const distArch = Math.hypot(x - arch.x, z - arch.z);
    if (distArch <= arch.shoalRadius + 16) {
      const dirX = distArch > 0.5 ? (x - arch.x) / distArch : Math.sin(yaw);
      const dirZ = distArch > 0.5 ? (z - arch.z) / distArch : Math.cos(yaw);
      const targetWaterDist = Math.max(arch.beachRadius + 3.2, distArch + 4.5);
      return {
        canCast: true,
        habitat: "abyss",
        spotLabel: `Vùng Biển ${arch.shortName}`,
        bobberX: isPositionAtSea(fwdX, fwdZ, islandBounds)
          ? fwdX
          : arch.x + dirX * targetWaterDist,
        bobberY: OCEAN_SURFACE_Y + 0.06,
        bobberZ: isPositionAtSea(fwdZ ? fwdX : fwdX, fwdZ, islandBounds)
          ? fwdZ
          : arch.z + dirZ * targetWaterDist,
      };
    }
  }

  // 3) Quanh 3 Đảo Kho báu ngoài khơi
  for (const isl of SECRET_OFFSHORE_ISLANDS) {
    const d = Math.hypot(x - isl.x, z - isl.z);
    if (d <= isl.radius + 14) {
      const angle = Math.atan2(x - isl.x, z - isl.z) || yaw;
      const rOut = isl.radius + 3.6;
      return {
        canCast: true,
        habitat: "abyss",
        spotLabel: `Vùng Biển ${isl.name}`,
        bobberX: isl.x + Math.sin(angle) * rOut,
        bobberY: OCEAN_SURFACE_Y + 0.06,
        bobberZ: isl.z + Math.cos(angle) * rOut,
      };
    }
  }

  // 4) Đang ở ngoài biển (trên thuyền / du thuyền / ca nô hoặc lội nước nông)
  const selfAtSea = isOnBoatOrSea || isPositionAtSea(x, z, islandBounds);
  const castPointAtSea = isPositionAtSea(fwdX, fwdZ, islandBounds);

  const distOutsideX = Math.max(
    0,
    islandBounds.minX - x,
    x - islandBounds.maxX
  );
  const distOutsideZ = Math.max(
    0,
    islandBounds.minZ - z,
    z - islandBounds.maxZ
  );
  const offshoreDistance = Math.hypot(distOutsideX, distOutsideZ);

  if (selfAtSea || castPointAtSea) {
    let bx = fwdX;
    let bz = fwdZ;
    if (!castPointAtSea) {
      // Nếu người chơi đứng sát bờ biển nhưng quay lưng vào đất liền, tự hướng phao ra phía biển gần nhất
      const toSouth = Math.abs(islandBounds.maxZ - z);
      const toNorth = Math.abs(z - islandBounds.minZ);
      const toWest = Math.abs(x - islandBounds.minX);
      const toEast = Math.abs(islandBounds.maxX - x);
      const minEdge = Math.min(toSouth, toNorth, toWest, toEast);
      if (minEdge === toSouth) {
        bx = x;
        bz = islandBounds.maxZ + 4.8;
      } else if (minEdge === toNorth) {
        bx = x;
        bz = islandBounds.minZ - 4.8;
      } else if (minEdge === toWest) {
        bx = islandBounds.minX - 4.8;
        bz = z;
      } else {
        bx = islandBounds.maxX + 4.8;
        bz = z;
      }
    }

    const habitat: FishHabitatZone =
      offshoreDistance >= 58
        ? "abyss"
        : offshoreDistance >= 22
          ? "offshore"
          : offshoreDistance >= 7
            ? "reef"
            : "coastal";

    const spotLabel =
      habitat === "abyss"
        ? "🌊 Vùng Đại Dương Sâu Xa Bờ"
        : habitat === "offshore"
          ? "⛵ Vùng Biển Khơi Xa"
          : habitat === "reef"
            ? "🪸 Thềm Rạn San Hô Ven Đảo"
            : "🏖️ Bờ Biển Bãi Cát Vàng";

    return {
      canCast: true,
      habitat,
      spotLabel,
      bobberX: bx,
      bobberY: OCEAN_SURFACE_Y + 0.06,
      bobberZ: bz,
    };
  }

  // 5) Đứng gần mép bờ đảo chính (trong phạm vi 8.5m tính từ ranh giới bờ biển)
  const nearSouth = islandBounds.maxZ - z <= 8.5;
  const nearNorth = z - islandBounds.minZ <= 8.5;
  const nearWest = x - islandBounds.minX <= 8.5;
  const nearEast = islandBounds.maxX - x <= 8.5;

  if (nearSouth || nearNorth || nearWest || nearEast) {
    let bx = x;
    let bz = z;
    if (nearSouth) bz = islandBounds.maxZ + 4.8;
    else if (nearNorth) bz = islandBounds.minZ - 4.8;
    else if (nearWest) bx = islandBounds.minX - 4.8;
    else bx = islandBounds.maxX + 4.8;

    return {
      canCast: true,
      habitat: "coastal",
      spotLabel: "🏖️ Bờ Biển Đại Đô Thị CodeLuma",
      bobberX: bx,
      bobberY: OCEAN_SURFACE_Y + 0.06,
      bobberZ: bz,
    };
  }

  return {
    canCast: false,
    habitat: "coastal",
    spotLabel: "Hãy ra Bờ Biển, Cầu Cảng hoặc lái Tàu ra khơi để quăng cần!",
    bobberX: fwdX,
    bobberY: OCEAN_SURFACE_Y + 0.06,
    bobberZ: fwdZ,
  };
}

function seededRandom(seed: number, offset: number): number {
  const x = Math.sin((seed + offset * 17.371) * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

export interface RollRealFishCatchParams {
  rod: FishingRodDef;
  upgradeLevel: number;
  bait: FishingBaitDef;
  habitat: FishHabitatZone;
  /** 0..1 (1 = bấm trúng ngay tâm Vùng Vàng!) */
  accuracyScore: number;
  seed?: number;
}

export interface RolledCatchResult {
  items: CaughtFishItem[];
  durabilityCost: number;
  consumedBaitId: FishingBaitId;
}

/**
 * Quay kết quả câu cá thực tế dựa trên:
 * - Bậc cần (1..20) + Cấp cường hóa (+0..+5) + Tải trọng tối đa `maxWeightKg`
 * - Loại Mồi câu
 * - Vùng biển (`coastal` / `reef` / `offshore` / `abyss`)
 * - Độ chuẩn xác khi giật cần (`accuracyScore`)
 */
export function rollRealFishCatch(
  params: RollRealFishCatchParams
): RolledCatchResult {
  const {
    rod,
    upgradeLevel,
    bait,
    habitat,
    accuracyScore,
    seed = Date.now(),
  } = params;
  const eff = computeEffectiveRodStats(rod, upgradeLevel);
  const totalLuck = eff.luckBonus + bait.luckBonus + accuracyScore * 0.65;

  const allowedHabitats: FishHabitatZone[] =
    habitat === "abyss"
      ? ["abyss", "offshore", "reef"]
      : habitat === "offshore"
        ? ["offshore", "reef", "coastal"]
        : habitat === "reef"
          ? ["reef", "coastal"]
          : ["coastal", "reef"];

  // Lọc cá phù hợp vùng nước và tải trọng dây câu (cho phép vượt nhẹ 1.35x tải cần nếu giật chuẩn)
  const maxCatchableKg = eff.maxWeightKg * (1 + accuracyScore * 0.45);
  let candidates = REAL_WORLD_FISH_SPECIES.filter(
    (sp) =>
      allowedHabitats.includes(sp.habitat) && sp.minWeightKg <= maxCatchableKg
  );
  if (candidates.length === 0) {
    candidates = REAL_WORLD_FISH_SPECIES.filter((sp) => sp.habitat === "coastal");
  }

  const rarityWeight = (r: RealFishRarity, spHabitat: FishHabitatZone): number => {
    const sameZoneBoost = spHabitat === habitat ? 1.45 : 0.75;
    switch (r) {
      case "common":
        return Math.max(8, 52 - totalLuck * 14) * sameZoneBoost;
      case "uncommon":
        return (26 + totalLuck * 8) * sameZoneBoost;
      case "rare":
        return (12 + totalLuck * 14) * sameZoneBoost;
      case "epic":
        return accuracyScore >= 0.42
          ? (4.5 + totalLuck * 11) * sameZoneBoost
          : 1.2;
      case "mythic":
        return accuracyScore >= 0.68
          ? (1.4 + totalLuck * 8.5) * sameZoneBoost
          : 0.25;
    }
  };

  const buildOneFish = (subSeedOffset: number): CaughtFishItem => {
    const rSpecies = seededRandom(seed, subSeedOffset + 1);
    const weights = candidates.map((sp) => rarityWeight(sp.rarity, sp.habitat));
    const totalW = weights.reduce((acc, w) => acc + w, 0);
    let cursor = rSpecies * totalW;
    let chosen = candidates[0];
    for (let i = 0; i < candidates.length; i += 1) {
      cursor -= weights[i];
      if (cursor <= 0) {
        chosen = candidates[i];
        break;
      }
    }

    // Tính cân nặng (cần càng xịn + giật càng chuẩn thì cá càng to!)
    const rWeight = seededRandom(seed, subSeedOffset + 2);
    const sizeFactor = Math.min(
      1,
      Math.pow(rWeight, Math.max(0.45, 1.35 - totalLuck * 0.28)) *
        (0.65 + accuracyScore * 0.35)
    );
    const cappedMaxKg = Math.min(chosen.maxWeightKg, maxCatchableKg * 1.15);
    const rawKg =
      chosen.minWeightKg +
      Math.max(0, cappedMaxKg - chosen.minWeightKg) * sizeFactor;
    const weightKg =
      rawKg >= 10 ? Math.round(rawKg * 10) / 10 : Math.round(rawKg * 100) / 100;

    // Quay Đột Biến (Phát sáng, Rainbow, Hoàng Kim, Pha Lê, Sấm Sét, Tinh Hà...)
    const totalMutChance = Math.min(
      0.9,
      eff.mutationChance + bait.mutationBonus + (accuracyScore >= 0.86 ? 0.1 : 0)
    );
    const rMutTrigger = seededRandom(seed, subSeedOffset + 3);
    let mutationId: FishMutationId = "normal";

    if (rMutTrigger < totalMutChance) {
      const mutPool = FISH_MUTATIONS.filter((m) => m.id !== "normal");
      const mutWeights = mutPool.map((m) => {
        let w = m.weightRollWeight;
        if (bait.favoredMutation === m.id) w *= 2.8;
        if (rod.tier >= 18 && (m.id === "rainbow" || m.id === "cosmic")) {
          w *= 2.4;
        } else if (rod.tier >= 14 && m.id === "bioluminescent") {
          w *= 1.8;
        }
        return w;
      });
      const sumMut = mutWeights.reduce((a, b) => a + b, 0);
      let mCursor = seededRandom(seed, subSeedOffset + 4) * sumMut;
      for (let i = 0; i < mutPool.length; i += 1) {
        mCursor -= mutWeights[i];
        if (mCursor <= 0) {
          mutationId = mutPool[i].id;
          break;
        }
      }
    }

    const mutation = FISH_MUTATION_BY_ID[mutationId];
    const weightRatio =
      chosen.maxWeightKg > chosen.minWeightKg
        ? (weightKg - chosen.minWeightKg) /
          (chosen.maxWeightKg - chosen.minWeightKg)
        : 0.5;
    // Cá càng to bán càng đắt (1.0x -> 1.85x), nhân thêm hệ số Đột biến (1.0x -> 10.0x)!
    const sizeMultiplier = 1 + Math.max(0, Math.min(1, weightRatio)) * 0.85;
    const sellCoins = Math.max(
      1,
      Math.round(chosen.baseCoins * sizeMultiplier * mutation.priceMultiplier)
    );

    return {
      uid: `fish-${seed}-${subSeedOffset}-${Math.floor(rSpecies * 9999)}`,
      speciesId: chosen.id,
      mutationId,
      weightKg,
      sellCoins,
      caughtAt: Date.now(),
    };
  };

  const firstFish = buildOneFish(10);
  const items: CaughtFishItem[] = [firstFish];

  const rDouble = seededRandom(seed, 99);
  if (eff.doubleCatchChance > 0 && rDouble < eff.doubleCatchChance) {
    items.push(buildOneFish(40));
  }

  const firstSpecies = REAL_FISH_BY_ID[firstFish.speciesId];
  const durabilityCost =
    firstSpecies &&
    (firstSpecies.rarity === "epic" || firstSpecies.rarity === "mythic")
      ? 2
      : 1;

  return {
    items,
    durabilityCost,
    consumedBaitId: bait.id,
  };
}

/** Tính tổng tiền Xu bán giỏ cá (tự bỏ qua các con cá người chơi đã bấm Khóa giữ lại). */
export function computeFishSaleTotal(
  items: CaughtFishItem[],
  options: { onlyNormalAndCommon?: boolean; nearHarborBonus?: boolean } = {}
): { soldUids: string[]; totalCoins: number; bonusCoins: number } {
  const soldUids: string[] = [];
  let baseSum = 0;

  for (const item of items) {
    if (item.locked) continue;
    const sp = REAL_FISH_BY_ID[item.speciesId];
    if (options.onlyNormalAndCommon) {
      const isHighRarity =
        sp?.rarity === "rare" || sp?.rarity === "epic" || sp?.rarity === "mythic";
      if (item.mutationId !== "normal" || isHighRarity) continue;
    }
    soldUids.push(item.uid);
    baseSum += item.sellCoins;
  }

  const multiplier = options.nearHarborBonus
    ? HARBOR_TACKLE_SHOP_POS.harborSellBonusMultiplier
    : 1;
  const totalCoins = Math.round(baseSum * multiplier);
  return {
    soldUids,
    totalCoins,
    bonusCoins: Math.max(0, totalCoins - baseSum),
  };
}
