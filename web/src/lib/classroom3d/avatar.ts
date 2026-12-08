import type {
  AchievementProgress,
  AvatarConfig,
  AvatarGender,
  BackpackId,
  EyewearId,
  HairStyleId,
  HeadAccessoryId,
  OutfitStyleId,
  PetId,
  TrailAuraId,
  UnlockStatus,
} from "./types";

export const GENDER_OPTIONS: {
  id: AvatarGender;
  emoji: string;
  label: string;
  desc: string;
}[] = [
  {
    id: "male",
    emoji: "👦",
    label: "Bạn Nam",
    desc: "Dáng thể thao khỏe khoắn, chân mày nam tính",
  },
  {
    id: "female",
    emoji: "👧",
    label: "Bạn Nữ",
    desc: "Mắt có hàng mi cong, nơ tóc xinh & dáng thanh thoát",
  },
];

export const OUTFIT_STYLES: {
  id: OutfitStyleId;
  emoji: string;
  label: string;
}[] = [
  { id: "hoodie", emoji: "🧥", label: "Áo Hoodie Studio" },
  { id: "polo_uniform", emoji: "👕", label: "Đồng phục Học viện" },
  { id: "sport_jersey", emoji: "⚽", label: "Đồ Đá Banh Số 10" },
  { id: "pleated_skirt", emoji: "👗", label: "Áo & Chân Váy Xếp Ly" },
  { id: "summer_swim", emoji: "🏊", label: "Đồ Bơi Hồ Bơi Resort" },
];

export const SKIN_TONES: { id: string; label: string; hex: string }[] = [
  { id: "porcelain", label: "Sáng mịn", hex: "#FFE4D0" },
  { id: "peach", label: "Hồng đào", hex: "#F7C9A6" },
  { id: "warm_sand", label: "Nắng nhẹ", hex: "#EAB387" },
  { id: "honey", label: "Mật ong", hex: "#D29263" },
  { id: "caramel", label: "Nâu ấm", hex: "#A86C44" },
  { id: "espresso", label: "Nâu đậm", hex: "#6F4329" },
];

export const HAIR_STYLES: {
  id: HairStyleId;
  label: string;
  recommendedFor?: AvatarGender;
}[] = [
  { id: "neat", label: "Gọn gàng", recommendedFor: "male" },
  { id: "spiky", label: "Dựng cá tính", recommendedFor: "male" },
  { id: "side_part", label: "Rẽ ngôi", recommendedFor: "male" },
  { id: "buzz", label: "Ngắn thể thao", recommendedFor: "male" },
  { id: "anime_tuft", label: "Tóc Anime", recommendedFor: "male" },
  { id: "curly", label: "Xoăn bồng" },
  { id: "bob", label: "Tóc Bob xinh", recommendedFor: "female" },
  { id: "ponytail", label: "Đuôi ngựa", recommendedFor: "female" },
  { id: "twin_buns", label: "Búi đôi dễ thương", recommendedFor: "female" },
  { id: "wavy", label: "Sóng dài", recommendedFor: "female" },
  { id: "long_straight", label: "Dài suôn mượt", recommendedFor: "female" },
  { id: "twin_tails", label: "Buộc hai bên", recommendedFor: "female" },
];

export const HAIR_COLORS: { id: string; label: string; hex: string }[] = [
  { id: "obsidian", label: "Đen tuyền", hex: "#1F2433" },
  { id: "chestnut", label: "Nâu hạt dẻ", hex: "#5D3A24" },
  { id: "amber", label: "Vàng mật", hex: "#D6943B" },
  { id: "indigo", label: "Tím Indigo", hex: "#5346E3" },
  { id: "sakura", label: "Hồng Sakura", hex: "#EC6EA6" },
  { id: "sky", label: "Xanh Sky", hex: "#38BDF8" },
  { id: "emerald", label: "Xanh Ngọc", hex: "#10B981" },
  { id: "silver", label: "Bạc ánh sao", hex: "#CBD5E1" },
];

export const SHIRT_COLORS: { id: string; label: string; hex: string }[] = [
  { id: "codeluma_indigo", label: "Indigo CodeLuma", hex: "#5346E3" },
  { id: "violet_spark", label: "Tím Spark", hex: "#7C3AED" },
  { id: "sky_dev", label: "Xanh Web", hex: "#0EA5E9" },
  { id: "mint_py", label: "Ngọc Python", hex: "#10B981" },
  { id: "amber_scratch", label: "Cam Scratch", hex: "#F59E0B" },
  { id: "rose_game", label: "Hồng Game", hex: "#EC4899" },
  { id: "coral_red", label: "Đỏ San hô", hex: "#EF4444" },
  { id: "slate_pro", label: "Đen Studio", hex: "#1E293B" },
  { id: "cloud_white", label: "Trắng Sữa", hex: "#F1F5F9" },
  { id: "teal_ocean", label: "Xanh Biển", hex: "#14B8A6" },
  { id: "lime_fresh", label: "Xanh Chanh", hex: "#84CC16" },
  { id: "gold_star", label: "Vàng Ngôi sao", hex: "#EAB308" },
];

export const PANTS_COLORS: { id: string; label: string; hex: string }[] = [
  { id: "denim", label: "Jean xanh", hex: "#2E4369" },
  { id: "charcoal", label: "Xám than", hex: "#1E2433" },
  { id: "khaki", label: "Kaki sáng", hex: "#B99976" },
  { id: "navy", label: "Xanh navy", hex: "#1E3A5F" },
  { id: "plum", label: "Tím đậm", hex: "#3B2854" },
  { id: "olive", label: "Xanh rêu", hex: "#3F5340" },
];

export const HEAD_ACCESSORIES: {
  id: HeadAccessoryId;
  label: string;
  unlockHint?: string;
}[] = [
  { id: "none", label: "Không đội" },
  { id: "cap", label: "Mũ lưỡi trai" },
  { id: "grad_cap", label: "Mũ tốt nghiệp" },
  {
    id: "headphones",
    label: "Tai nghe Gaming",
    unlockHint: "Khai báo Link Google Drive",
  },
  {
    id: "cat_ears",
    label: "Tai mèo Coder",
    unlockHint: "Hồ sơ Sản phẩm đạt ≥ 50%",
  },
  {
    id: "crown",
    label: "Vương miện Sao vàng",
    unlockHint: "Hoàn thiện Sản phẩm 100%",
  },
];

export const EYEWEAR_OPTIONS: {
  id: EyewearId;
  label: string;
  unlockHint?: string;
}[] = [
  { id: "none", label: "Không đeo" },
  { id: "glasses", label: "Kính cận Studio" },
  {
    id: "pixel_shades",
    label: "Kính râm Pixel",
    unlockHint: "Khai báo Link Google Drive",
  },
  {
    id: "vr_visor",
    label: "Kính VR Holo",
    unlockHint: "Hoàn thiện Sản phẩm 100%",
  },
];

export const BACKPACK_OPTIONS: {
  id: BackpackId;
  label: string;
  unlockHint?: string;
}[] = [
  { id: "none", label: "Không mang" },
  { id: "studio_pack", label: "Balo CodeLuma" },
  {
    id: "star_wings",
    label: "Cánh ánh sao",
    unlockHint: "Góp ý sản phẩm cho bạn cùng lớp",
  },
  {
    id: "jetpack",
    label: "Jetpack Tên lửa",
    unlockHint: "Hoàn thiện Sản phẩm 100%",
  },
];

export const PET_OPTIONS: {
  id: PetId;
  label: string;
  description: string;
  unlockHint?: string;
}[] = [
  { id: "none", label: "Không mang pet", description: "Đi một mình gọn gàng" },
  {
    id: "rubber_duck",
    label: "Vịt cao su Debug",
    description: "Người bạn gỡ lỗi kinh điển của mọi lập trình viên!",
  },
  {
    id: "coder_cat",
    label: "Mèo Coder",
    description: "Chú mèo con đeo khăn tím mê gõ bàn phím.",
    unlockHint: "Hồ sơ Sản phẩm đạt ≥ 50%",
  },
  {
    id: "pixel_dragon",
    label: "Rồng Pixel mini",
    description: "Chú rồng con vỗ cánh theo sát từng bước chân.",
    unlockHint: "Góp ý sản phẩm cho ít nhất 1 bạn",
  },
  {
    id: "luma_robot",
    label: "Robot Luma",
    description: "Trợ lý AI bay lơ lửng phát sáng biểu tượng < ✦ >!",
    unlockHint: "Hoàn thiện Sản phẩm cuối khóa 100%",
  },
];

export const TRAIL_AURA_OPTIONS: {
  id: TrailAuraId;
  label: string;
  unlockHint?: string;
}[] = [
  { id: "none", label: "Tắt hào quang" },
  { id: "indigo_ring", label: "Vòng sáng Indigo" },
  {
    id: "sparkle",
    label: "Hào quang Sao vàng",
    unlockHint: "Hoàn thiện Sản phẩm 100%",
  },
];

const VALID_SKIN = new Set(SKIN_TONES.map((s) => s.hex));
const VALID_HAIR_STYLE = new Set<HairStyleId>(HAIR_STYLES.map((h) => h.id));
const VALID_HAIR_COLOR = new Set(HAIR_COLORS.map((h) => h.hex));
const VALID_SHIRT = new Set(SHIRT_COLORS.map((s) => s.hex));
const VALID_PANTS = new Set(PANTS_COLORS.map((p) => p.hex));
const VALID_OUTFIT = new Set<OutfitStyleId>(OUTFIT_STYLES.map((o) => o.id));

/** Áp mẫu ngoại hình đẹp sẵn ngay khi học viên bấm chuyển Nam / Nữ trong Xưởng Nhân Vật. */
export function applyGenderPreset(
  current: AvatarConfig,
  gender: AvatarGender
): AvatarConfig {
  if (gender === "female") {
    const femaleHairs: HairStyleId[] = [
      "long_straight",
      "ponytail",
      "twin_tails",
      "bob",
      "twin_buns",
      "wavy",
    ];
    const nextHair = femaleHairs.includes(current.hairStyle)
      ? current.hairStyle
      : "long_straight";
    return {
      ...current,
      gender: "female",
      hairStyle: nextHair,
      outfitStyle:
        current.outfitStyle === "summer_swim" ? "summer_swim" : "pleated_skirt",
      shirtColor:
        current.shirtColor === "#1E293B" ? "#EC4899" : current.shirtColor,
    };
  }

  const maleHairs: HairStyleId[] = [
    "neat",
    "spiky",
    "side_part",
    "buzz",
    "anime_tuft",
    "curly",
  ];
  const nextHair = maleHairs.includes(current.hairStyle)
    ? current.hairStyle
    : "neat";
  return {
    ...current,
    gender: "male",
    hairStyle: nextHair,
    outfitStyle:
      current.outfitStyle === "pleated_skirt"
        ? "hoodie"
        : (current.outfitStyle ?? "hoodie"),
  };
}

/** Tính toàn bộ vật phẩm & danh hiệu đã mở khóa dựa trên tiến độ học thật từ DB. */
export function computeClassroomUnlocks(
  progress: AchievementProgress
): UnlockStatus {
  const isAll = progress.isTeacher;
  const hasDrive = isAll || progress.hasDriveLink;
  const halfProject = isAll || progress.projectReadinessPercent >= 50;
  const fullProject = isAll || progress.projectReadinessPercent >= 100;
  const hasCommented = isAll || progress.commentsGivenCount >= 1;

  const unlockedAccessories: HeadAccessoryId[] = ["none", "cap", "grad_cap"];
  if (hasDrive) unlockedAccessories.push("headphones");
  if (halfProject) unlockedAccessories.push("cat_ears");
  if (fullProject) unlockedAccessories.push("crown");

  const unlockedEyewear: EyewearId[] = ["none", "glasses"];
  if (hasDrive) unlockedEyewear.push("pixel_shades");
  if (fullProject) unlockedEyewear.push("vr_visor");

  const unlockedBackpacks: BackpackId[] = ["none", "studio_pack"];
  if (hasCommented) unlockedBackpacks.push("star_wings");
  if (fullProject) unlockedBackpacks.push("jetpack");

  const unlockedPets: PetId[] = ["none", "rubber_duck"];
  if (halfProject) unlockedPets.push("coder_cat");
  if (hasCommented) unlockedPets.push("pixel_dragon");
  if (fullProject) unlockedPets.push("luma_robot");

  const unlockedAuras: TrailAuraId[] = ["none", "indigo_ring"];
  if (fullProject) unlockedAuras.push("sparkle");

  let badgeTitle: string | null = null;
  if (progress.isTeacher) {
    badgeTitle = "Thầy giáo";
  } else if (progress.commentsGivenCount >= 3) {
    badgeTitle = "Nhà phê bình Sao vàng";
  } else if (progress.commentsGivenCount >= 1) {
    badgeTitle = "Người góp ý tận tâm";
  }

  return {
    unlockedAccessories,
    unlockedEyewear,
    unlockedBackpacks,
    unlockedPets,
    unlockedAuras,
    badgeTitle,
    milestones: [
      {
        id: "drive",
        title: "Khai báo Link Google Drive cá nhân",
        reward: "Tai nghe Gaming & Kính râm Pixel",
        done: hasDrive,
        progressLabel: hasDrive ? "Đã hoàn thành" : "Chưa khai báo",
      },
      {
        id: "project_50",
        title: "Hồ sơ Sản phẩm cuối khóa đạt ≥ 50%",
        reward: "Tai mèo Coder & Thú cưng Mèo Coder",
        done: halfProject,
        progressLabel: isAll ? "Đặc quyền Giáo viên" : `${progress.projectReadinessPercent}% / 50%`,
      },
      {
        id: "comments",
        title: "Góp ý tích cực sản phẩm cho bạn cùng lớp",
        reward: "Rồng Pixel mini, Cánh ánh sao & Danh hiệu",
        done: hasCommented,
        progressLabel: isAll
          ? "Đặc quyền Giáo viên"
          : `${progress.commentsGivenCount} lời góp ý`,
      },
      {
        id: "project_100",
        title: "Hoàn thiện Sản phẩm cuối khóa 100%",
        reward: "Robot Luma, Vương miện Sao vàng, Kính VR, Jetpack & Hào quang",
        done: fullProject,
        progressLabel: isAll
          ? "Đặc quyền Giáo viên"
          : `${progress.projectReadinessPercent}% / 100%`,
      },
    ],
  };
}

/** Tạo avatar mặc định ổn định, tươi sáng theo userId + vai trò (không bị nháy giữa các phiên). */
export function defaultAvatarForUser(
  userId: string,
  role: "teacher" | "student"
): AvatarConfig {
  let hash = 0;
  for (let i = 0; i < userId.length; i += 1) {
    hash = (hash * 31 + userId.charCodeAt(i)) >>> 0;
  }

  if (role === "teacher") {
    return {
      gender: "male",
      outfitStyle: "polo_uniform",
      skinTone: SKIN_TONES[1].hex,
      hairStyle: "side_part",
      hairColor: HAIR_COLORS[0].hex,
      shirtColor: SHIRT_COLORS[9].hex,
      pantsColor: PANTS_COLORS[1].hex,
      headAccessory: "crown",
      eyewear: "glasses",
      backpack: "none",
      pet: "luma_robot",
      trailAura: "indigo_ring",
    };
  }

  const isFemale = hash % 2 === 1;
  const femaleHairs: HairStyleId[] = [
    "long_straight",
    "ponytail",
    "bob",
    "twin_buns",
    "wavy",
    "twin_tails",
  ];
  const maleHairs: HairStyleId[] = [
    "neat",
    "spiky",
    "side_part",
    "anime_tuft",
    "curly",
    "buzz",
  ];

  return {
    gender: isFemale ? "female" : "male",
    outfitStyle: isFemale ? "pleated_skirt" : "hoodie",
    skinTone: SKIN_TONES[hash % 4].hex,
    hairStyle: isFemale
      ? femaleHairs[hash % femaleHairs.length]
      : maleHairs[hash % maleHairs.length],
    hairColor: HAIR_COLORS[hash % 5].hex,
    shirtColor: SHIRT_COLORS[hash % SHIRT_COLORS.length].hex,
    pantsColor: PANTS_COLORS[hash % PANTS_COLORS.length].hex,
    headAccessory: "none",
    eyewear: hash % 4 === 0 ? "glasses" : "none",
    backpack: "studio_pack",
    pet: "rubber_duck",
    trailAura: "none",
  };
}

/** Làm sạch & đối chiếu AvatarConfig với danh sách mở khóa thật (cả client lẫn server). */
export function sanitizeAvatarConfig(
  raw: unknown,
  fallback: AvatarConfig,
  unlocks?: UnlockStatus
): AvatarConfig {
  if (!raw || typeof raw !== "object") return fallback;
  const r = raw as Partial<Record<keyof AvatarConfig, unknown>>;

  const pickHex = (val: unknown, valid: Set<string>, fb: string): string =>
    typeof val === "string" && valid.has(val) ? val : fb;

  const hairStyle: HairStyleId =
    typeof r.hairStyle === "string" &&
    VALID_HAIR_STYLE.has(r.hairStyle as HairStyleId)
      ? (r.hairStyle as HairStyleId)
      : fallback.hairStyle;

  const allowedAcc = unlocks
    ? new Set<HeadAccessoryId>(unlocks.unlockedAccessories)
    : new Set<HeadAccessoryId>(HEAD_ACCESSORIES.map((a) => a.id));
  const headAccessory: HeadAccessoryId =
    typeof r.headAccessory === "string" &&
    allowedAcc.has(r.headAccessory as HeadAccessoryId)
      ? (r.headAccessory as HeadAccessoryId)
      : fallback.headAccessory;

  const allowedEye = unlocks
    ? new Set<EyewearId>(unlocks.unlockedEyewear)
    : new Set<EyewearId>(EYEWEAR_OPTIONS.map((e) => e.id));
  const eyewear: EyewearId =
    typeof r.eyewear === "string" && allowedEye.has(r.eyewear as EyewearId)
      ? (r.eyewear as EyewearId)
      : fallback.eyewear;

  const allowedPack = unlocks
    ? new Set<BackpackId>(unlocks.unlockedBackpacks)
    : new Set<BackpackId>(BACKPACK_OPTIONS.map((b) => b.id));
  const backpack: BackpackId =
    typeof r.backpack === "string" && allowedPack.has(r.backpack as BackpackId)
      ? (r.backpack as BackpackId)
      : fallback.backpack;

  const allowedPet = unlocks
    ? new Set<PetId>(unlocks.unlockedPets)
    : new Set<PetId>(PET_OPTIONS.map((p) => p.id));
  const pet: PetId =
    typeof r.pet === "string" && allowedPet.has(r.pet as PetId)
      ? (r.pet as PetId)
      : fallback.pet;

  const allowedAura = unlocks
    ? new Set<TrailAuraId>(unlocks.unlockedAuras)
    : new Set<TrailAuraId>(TRAIL_AURA_OPTIONS.map((a) => a.id));
  const trailAura: TrailAuraId =
    typeof r.trailAura === "string" &&
    allowedAura.has(r.trailAura as TrailAuraId)
      ? (r.trailAura as TrailAuraId)
      : fallback.trailAura;

  const gender: AvatarGender =
    r.gender === "female" || r.gender === "male"
      ? r.gender
      : (fallback.gender ?? "male");

  const outfitStyle: OutfitStyleId =
    typeof r.outfitStyle === "string" &&
    VALID_OUTFIT.has(r.outfitStyle as OutfitStyleId)
      ? (r.outfitStyle as OutfitStyleId)
      : (fallback.outfitStyle ?? (gender === "female" ? "pleated_skirt" : "hoodie"));

  return {
    gender,
    outfitStyle,
    skinTone: pickHex(r.skinTone, VALID_SKIN, fallback.skinTone),
    hairStyle,
    hairColor: pickHex(r.hairColor, VALID_HAIR_COLOR, fallback.hairColor),
    shirtColor: pickHex(r.shirtColor, VALID_SHIRT, fallback.shirtColor),
    pantsColor: pickHex(r.pantsColor, VALID_PANTS, fallback.pantsColor),
    headAccessory,
    eyewear,
    backpack,
    pet,
    trailAura,
  };
}
