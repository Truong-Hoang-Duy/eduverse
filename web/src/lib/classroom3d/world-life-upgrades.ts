import type { AchievementProgress, PetId, WeatherKind } from "./types";

// ============================================================================
// 8. THỜI TIẾT ĐỘNG ĐIỆN ẢNH 60 FPS & SỰ KIỆN SAO BĂNG ƯỚC NGUYỆN
// ============================================================================

export const WEATHER_OPTIONS: {
  id: WeatherKind;
  emoji: string;
  label: string;
  desc: string;
}[] = [
  {
    id: "clear",
    emoji: "☀️",
    label: "Trời Quang",
    desc: "Nắng gió biển Địa Trung Hải trong trẻo",
  },
  {
    id: "sakura_breeze",
    emoji: "🌸",
    label: "Mưa Hoa Anh Đào",
    desc: "Cánh hoa Sakura hồng bay theo gió khắp thành phố",
  },
  {
    id: "lofi_rain",
    emoji: "🌧️",
    label: "Mưa Rào Lo-Fi",
    desc: "Cơn mưa bạc dịu mát cực chill khi ngồi code & uống cafe",
  },
  {
    id: "double_rainbow",
    emoji: "🌈",
    label: "Cầu Vồng Đôi",
    desc: "Cầu vồng đôi rực rỡ bắc ngang vịnh biển sau mưa",
  },
  {
    id: "meteor_shower",
    emoji: "🌠",
    label: "Mưa Sao Băng",
    desc: "Sao băng vụt sáng trên bầu trời — bấm [E] để ước nguyện!",
  },
];

// ============================================================================
// 9. THÚ CƯNG LẬP TRÌNH TIẾN HÓA 3 CẤP ĐỘ & CHÀO HỎI XÃ HỘI
// ============================================================================

export type PetEvolutionTier = 1 | 2 | 3;

export const PET_EVOLUTION_META: Record<
  PetEvolutionTier,
  {
    tier: PetEvolutionTier;
    title: string;
    badge: string;
    scale: number;
    auraHex: string | null;
    desc: string;
  }
> = {
  1: {
    tier: 1,
    title: "Cấp 1 · Ấu Thơ",
    badge: "Lv.1",
    scale: 0.92,
    auraHex: null,
    desc: "Người bạn nhỏ đồng hành từ những dòng code đầu tiên",
  },
  2: {
    tier: 2,
    title: "Cấp 2 · Trưởng Thành",
    badge: "Lv.2 ✦",
    scale: 1.1,
    auraHex: "#38BDF8",
    desc: "Mở khóa khi có Link Drive hoặc Sản phẩm cuối khóa đạt ≥ 50%",
  },
  3: {
    tier: 3,
    title: "Cấp 3 · Huyền Thoại",
    badge: "Lv.3 👑",
    scale: 1.26,
    auraHex: "#FACC15",
    desc: "Hình thái Hoàng Kim có Vương miện & Vòng Sao (Sản phẩm ≥ 90% + góp ý bạn bè)",
  },
};

export function computePetEvolutionTier(
  progress: AchievementProgress
): PetEvolutionTier {
  if (progress.isTeacher) return 3;
  if (
    progress.projectReadinessPercent >= 90 &&
    progress.commentsGivenCount >= 1
  ) {
    return 3;
  }
  if (progress.hasDriveLink || progress.projectReadinessPercent >= 50) {
    return 2;
  }
  return 1;
}

/** Kiểm tra xem thú cưng của người chơi có đang đứng gần thú cưng của bạn khác để vẫy chào không! */
export function hasNearbyFriendPet(
  ownerId: string,
  ownerPet: PetId,
  ownerPos: { x: number; z: number },
  players: { userId: string; x: number; z: number; avatar: { pet: PetId } }[]
): boolean {
  if (ownerPet === "none") return false;
  for (const other of players) {
    if (other.userId === ownerId) continue;
    if (!other.avatar || other.avatar.pet === "none") continue;
    if (Math.hypot(ownerPos.x - other.x, ownerPos.z - other.z) <= 3.8) {
      return true;
    }
  }
  return false;
}

// ============================================================================
// 10. CÂU CÁ THUẬT TOÁN Ở CẦU CẢNG / DU THUYỀN & 3 ĐẢO KHO BÁU NGOÀI KHƠI
// ============================================================================

export type SeaCreatureRarity = "R" | "SR" | "SSR" | "UR";

export interface CodingSeaCreature {
  id: string;
  name: string;
  emoji: string;
  rarity: SeaCreatureRarity;
  coins: number;
  weightKg: string;
  codingTip: string;
}

export const CODING_SEA_CREATURES: CodingSeaCreature[] = [
  {
    id: "python_ray",
    name: "Cá Đuối Python Mượt Mà",
    emoji: "🐟",
    rarity: "R",
    coins: 12,
    weightKg: "2.4 kg",
    codingTip: "Thụt lề 4 dấu cách đều đặn giúp code Python sạch đẹp không lỗi!",
  },
  {
    id: "ts_squid",
    name: "Mực Ống TypeScript Kiểu Tĩnh",
    emoji: "🦑",
    rarity: "R",
    coins: 14,
    weightKg: "1.8 kg",
    codingTip: "Khai báo kiểu rõ ràng giúp bắt lỗi ngay trước khi chạy chương trình.",
  },
  {
    id: "html_starfish",
    name: "Sao Biển HTML5 Ngữ Nghĩa",
    emoji: "⭐",
    rarity: "R",
    coins: 12,
    weightKg: "0.9 kg",
    codingTip: "Dùng đúng thẻ `<header>`, `<main>`, `<button>` giúp web chuẩn truy cập!",
  },
  {
    id: "css_clownfish",
    name: "Cá Hề Flexbox Sắc Màu",
    emoji: "🐠",
    rarity: "R",
    coins: 15,
    weightKg: "1.2 kg",
    codingTip: "`justify-content: center` + `align-items: center` căn giữa mọi khối!",
  },
  {
    id: "rust_crab",
    name: "Cua Hoàng Đế An Toàn Bộ Nhớ",
    emoji: "🦀",
    rarity: "SR",
    coins: 22,
    weightKg: "4.6 kg",
    codingTip: "Quản lý vòng đời tài nguyên chặt chẽ giúp ứng dụng chạy siêu bền.",
  },
  {
    id: "git_octopus",
    name: "Bạch Tuộc Git-Merge 8 Nhánh",
    emoji: "🐙",
    rarity: "SR",
    coins: 25,
    weightKg: "6.5 kg",
    codingTip: "Luôn tạo nhánh `feature/` riêng khi làm tính năng mới để tránh xung đột!",
  },
  {
    id: "react_puffer",
    name: "Cá Nóc React Memo Tốc Độ",
    emoji: "🐡",
    rarity: "SR",
    coins: 24,
    weightKg: "3.1 kg",
    codingTip: "`React.memo` và `useCallback` giúp giao diện không render thừa!",
  },
  {
    id: "docker_whale",
    name: "Cá Voi Xanh Container",
    emoji: "🐳",
    rarity: "SSR",
    coins: 38,
    weightKg: "42.0 kg",
    codingTip: "Đóng gói môi trường chuẩn giúp code chạy giống hệt nhau trên mọi máy.",
  },
  {
    id: "firewall_shark",
    name: "Cá Mập Lá Chắn Bảo Mật RLS",
    emoji: "🦈",
    rarity: "SSR",
    coins: 42,
    weightKg: "58.5 kg",
    codingTip: "Phân quyền ở tầng Database (RLS) bảo vệ dữ liệu an toàn tuyệt đối!",
  },
  {
    id: "dolphin_ai",
    name: "Cá Heo Trí Tuệ Nhân Tạo Gemini",
    emoji: "🐬",
    rarity: "SSR",
    coins: 45,
    weightKg: "36.2 kg",
    codingTip: "Prompt càng rõ ngữ cảnh và định dạng đầu ra thì AI trả lời càng chuẩn.",
  },
  {
    id: "algo_golden_turtle",
    name: "Thần Kim Quy Thuật Toán O(1)",
    emoji: "🐢",
    rarity: "UR",
    coins: 75,
    weightKg: "88.8 kg",
    codingTip: "Bảng băm (Hash Map / Set) giúp tra cứu dữ liệu tức thì O(1)!",
  },
  {
    id: "source_treasure_chest",
    name: "Rương Kho Báu Mã Nguồn Hoàng Kim",
    emoji: "👑",
    rarity: "UR",
    coins: 90,
    weightKg: "100.0 kg",
    codingTip: "Kiên trì hoàn thiện sản phẩm mỗi ngày chính là kho báu lớn nhất!",
  },
];

export function rollFishingCatch(
  accuracyScore: number, // 0..1 (1 = bấm trúng hồng tâm vàng!)
  seed: number = Date.now()
): CodingSeaCreature {
  const r = Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1;
  let targetRarity: SeaCreatureRarity = "R";
  if (accuracyScore >= 0.88) {
    targetRarity = r > 0.52 ? "UR" : "SSR";
  } else if (accuracyScore >= 0.65) {
    targetRarity = r > 0.65 ? "SSR" : "SR";
  } else if (accuracyScore >= 0.38) {
    targetRarity = r > 0.5 ? "SR" : "R";
  }
  const pool = CODING_SEA_CREATURES.filter((c) => c.rarity === targetRarity);
  const idx = Math.floor(r * pool.length) % pool.length;
  return pool[idx] ?? CODING_SEA_CREATURES[0];
}

export const CITY_FISHING_PIERS: {
  id: string;
  label: string;
  x: number;
  z: number;
  waterX: number;
  waterZ: number;
}[] = [
  {
    id: "fish-pier-south",
    label: "Điểm Câu Cá Cầu Cảng Bờ Nam",
    x: 58.5,
    z: 92.5,
    waterX: 58.5,
    waterZ: 98.5,
  },
  {
    id: "fish-pier-west",
    label: "Điểm Câu Cá Bến Cảng Phố Hàng Rong",
    x: -117.5,
    z: 5.2,
    waterX: -123.5,
    waterZ: 5.2,
  },
  {
    id: "fish-pier-east",
    label: "Điểm Câu Cá Vịnh Hải Đăng Bờ Đông",
    x: 117.5,
    z: -4.8,
    waterX: 123.5,
    waterZ: -4.8,
  },
];

export interface SecretOffshoreIslandDef {
  id: string;
  name: string;
  emoji: string;
  theme: "golden_turtle" | "neon_coral" | "binary_pirate";
  x: number;
  z: number;
  radius: number;
  rewardCoins: number;
  accentHex: string;
  secretTitle: string;
  secretWisdom: string;
}

export const SECRET_OFFSHORE_ISLANDS: SecretOffshoreIslandDef[] = [
  {
    id: "island-golden-turtle",
    name: "Đảo Rùa Vàng Đông Bắc",
    emoji: "🐢",
    theme: "golden_turtle",
    x: 168.0,
    z: -134.0,
    radius: 13.5,
    rewardCoins: 45,
    accentHex: "#FACC15",
    secretTitle: "Huy Hiệu Nhà Thám Hiểm Rùa Vàng",
    secretWisdom:
      "Chia bài toán lớn thành các hàm nhỏ độc lập (Divide & Conquer) giúp chinh phục mọi dự án!",
  },
  {
    id: "island-neon-coral",
    name: "Đảo San Hô Phát Quang Tây Nam",
    emoji: "🪸",
    theme: "neon_coral",
    x: -172.0,
    z: 132.0,
    radius: 13.0,
    rewardCoins: 45,
    accentHex: "#22D3EE",
    secretTitle: "Huy Hiệu Ngọc Trai Đại Dương Số",
    secretWisdom:
      "Giao diện tốt không chỉ đẹp mà còn phải phản hồi tức thì từng thao tác của người dùng!",
  },
  {
    id: "island-binary-pirate",
    name: "Đảo Kho Báu Hải Tặc Binary Tây Bắc",
    emoji: "🏴‍☠️",
    theme: "binary_pirate",
    x: -166.0,
    z: -132.0,
    radius: 14.0,
    rewardCoins: 55,
    accentHex: "#F43F5E",
    secretTitle: "Huy Hiệu Thuyền Trưởng Mã Nhị Phân",
    secretWisdom:
      "Mọi hình ảnh, âm thanh và thế giới 3D kỳ diệu đều được dệt nên từ những bit 0 và 1!",
  },
];
