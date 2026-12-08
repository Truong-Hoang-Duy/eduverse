import type { CourseTrackKey } from "@/lib/course-theme";

import type { EmoteId, MapThemeId, TimeOfDay } from "./types";

export interface EmoteDefinition {
  id: EmoteId;
  hotkey: string;
  emoji: string;
  label: string;
  durationMs: number;
  accentHex: string;
  /** Emote yên tĩnh được phép dùng cả trong chế độ Tập trung code */
  allowedInFocusMode: boolean;
}

export const EMOTE_LIST: EmoteDefinition[] = [
  {
    id: "raise_hand",
    hotkey: "1",
    emoji: "🙋",
    label: "Giơ tay hỏi bài",
    durationMs: 12_000,
    accentHex: "#F59E0B",
    allowedInFocusMode: true,
  },
  {
    id: "done",
    hotkey: "2",
    emoji: "✅",
    label: "Xong bài rồi!",
    durationMs: 5_000,
    accentHex: "#10B981",
    allowedInFocusMode: true,
  },
  {
    id: "clap",
    hotkey: "3",
    emoji: "👏",
    label: "Vỗ tay",
    durationMs: 4_500,
    accentHex: "#38BDF8",
    allowedInFocusMode: false,
  },
  {
    id: "fireworks",
    hotkey: "4",
    emoji: "🎉",
    label: "Pháo hoa 3D",
    durationMs: 4_500,
    accentHex: "#EC4899",
    allowedInFocusMode: false,
  },
  {
    id: "dance",
    hotkey: "5",
    emoji: "💃",
    label: "Nhảy ăn mừng",
    durationMs: 6_500,
    accentHex: "#A855F7",
    allowedInFocusMode: false,
  },
  {
    id: "heart",
    hotkey: "6",
    emoji: "❤️",
    label: "Thả tim",
    durationMs: 4_500,
    accentHex: "#F43F5E",
    allowedInFocusMode: false,
  },
  {
    id: "boba",
    hotkey: "7",
    emoji: "🧋",
    label: "Trà sữa / Giải lao",
    durationMs: 7_000,
    accentHex: "#D97706",
    allowedInFocusMode: false,
  },
  {
    id: "thinking",
    hotkey: "8",
    emoji: "🤔",
    label: "Đang suy nghĩ / Debug",
    durationMs: 6_500,
    accentHex: "#6366F1",
    allowedInFocusMode: true,
  },
  {
    id: "speed_coder",
    hotkey: "9",
    emoji: "⚡",
    label: "Coder Tốc độ",
    durationMs: 8_000,
    accentHex: "#EAB308",
    allowedInFocusMode: true,
  },
];

export const EMOTE_BY_ID: Record<EmoteId, EmoteDefinition> = Object.fromEntries(
  EMOTE_LIST.map((e) => [e.id, e])
) as Record<EmoteId, EmoteDefinition>;

export const QUICK_PHRASES: string[] = [
  "Em xong bài rồi thầy ơi! ✅",
  "Cho em hỏi chỗ này chút ạ! 🙋",
  "Sản phẩm của bạn đỉnh quá! 🚀",
  "Cố lên cả lớp ơi! 🔥",
  "Ủng hộ nhiệt tình luôn! 👏",
  "Bug đã bị tiêu diệt! 🐛",
  "Hẹn gặp ở Demo Day nhé! 🌟",
  "Thầy ơi chiếu bài của em với! 🎤",
];

export interface World3DPalette {
  accentHex: string;
  secondaryHex: string;
  skyTopHex: string;
  fogHex: string;
  ambientColor: string;
  ambientIntensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPosition: [number, number, number];
  floorHex: string;
  floorTileHex: string;
  wallHex: string;
  podiumHex: string;
  glowStripHex: string;
}

/** Bảng nhấn hài hòa phong cách Japandi (Teal · Cam San Hô · Xanh Rêu · Vàng Mật — hạn chế tông tím gắt). */
const TRACK_ACCENTS: Record<
  CourseTrackKey,
  { accent: string; secondary: string }
> = {
  scratch: { accent: "#E88D39", secondary: "#F2B84B" },
  game: { accent: "#E07A5F", secondary: "#2B8A9C" },
  app: { accent: "#2A9D8F", secondary: "#52B788" },
  web: { accent: "#2B8A9C", secondary: "#4EA8DE" },
  cs: { accent: "#2B8A9C", secondary: "#E9B44C" },
  other: { accent: "#2B8A9C", secondary: "#E07A5F" },
};

export interface MapThemeOption {
  id: MapThemeId;
  emoji: string;
  label: string;
  shortLabel: string;
  description: string;
}

export const MAP_THEME_OPTIONS: MapThemeOption[] = [
  {
    id: "studio",
    emoji: "🏢",
    label: "Japandi Gỗ Sồi",
    shortLabel: "Gỗ Sồi",
    description: "Gỗ sồi ấm, kem bơ & xanh Teal dịu mắt",
  },
  {
    id: "kyoto_zen",
    emoji: "🏮",
    label: "Vườn Trà Kyoto",
    shortLabel: "Kyoto",
    description: "Gỗ tuyết tùng, giấy Washi & sắc hoa anh đào",
  },
  {
    id: "nordic_glass",
    emoji: "❄️",
    label: "Nhà Kính Bắc Âu",
    shortLabel: "Bắc Âu",
    description: "Gỗ bạch dương sáng, kính xanh băng & mật ong",
  },
  {
    id: "creative_park",
    emoji: "🌳",
    label: "Đảo Công viên",
    shortLabel: "Công viên",
    description: "Thảm cỏ xanh mát & bầu trời trong lành",
  },
  {
    id: "space_station",
    emoji: "🚀",
    label: "Trạm Công nghệ",
    shortLabel: "Vũ trụ",
    description: "Slate-Teal hiện đại & bầu trời đầy sao",
  },
  {
    id: "cyber_ocean",
    emoji: "🌊",
    label: "Thủy Cung Đại Dương",
    shortLabel: "Đại Dương",
    description: "Xanh biển sâu phát quang & san hô cam ấm",
  },
];

/** Sinh bảng màu ánh sáng & vật liệu 3D phong cách Japandi (Gỗ Sồi · Kem Ấm · Xanh Rêu · Xanh Teal dịu mắt). */
export function get3DThemePalette(
  trackKey: CourseTrackKey,
  mapTheme: MapThemeId,
  timeOfDay: TimeOfDay
): World3DPalette {
  const { accent, secondary } = TRACK_ACCENTS[trackKey] ?? TRACK_ACCENTS.other;

  if (mapTheme === "cyber_ocean") {
    return {
      accentHex: "#2EC4B6",
      secondaryHex: "#FF7F6B",
      skyTopHex: "#1E5270",
      fogHex: "#2B6A8A",
      ambientColor: "#D6F5F3",
      ambientIntensity: 0.78,
      sunColor: "#E8FAFF",
      sunIntensity: 1.18,
      sunPosition: [10, 22, 10],
      floorHex: "#1B465C",
      floorTileHex: "#235770",
      wallHex: "#16394C",
      podiumHex: "#245A73",
      glowStripHex: "#2EC4B6",
    };
  }

  if (mapTheme === "kyoto_zen") {
    const isNight = timeOfDay === "studio_night";
    const isSunset = timeOfDay === "sunset";
    return {
      accentHex: "#C8553D",
      secondaryHex: "#4F772D",
      skyTopHex: isNight ? "#1E2430" : isSunset ? "#FAD4C0" : "#FCEBF0",
      fogHex: isNight ? "#242C3A" : isSunset ? "#FCE4D6" : "#FDF3F6",
      ambientColor: isNight ? "#EEDAC5" : "#FFF8F0",
      ambientIntensity: isNight ? 0.68 : 0.8,
      sunColor: isNight ? "#FFE1B5" : isSunset ? "#F8B195" : "#FFF6EA",
      sunIntensity: isNight ? 0.96 : 1.2,
      sunPosition: isSunset ? [-12, 13, 12] : [12, 19, 11],
      floorHex: isNight ? "#4B3B2E" : "#DFC9A6",
      floorTileHex: isNight ? "#594637" : "#D3B991",
      wallHex: isNight ? "#2D2724" : "#F7F2E8",
      podiumHex: isNight ? "#5A4435" : "#C9A57B",
      glowStripHex: "#F4A261",
    };
  }

  if (mapTheme === "nordic_glass") {
    const isNight = timeOfDay === "studio_night";
    const isSunset = timeOfDay === "sunset";
    return {
      accentHex: "#3B6E8C",
      secondaryHex: "#D99B4E",
      skyTopHex: isNight ? "#142230" : isSunset ? "#F2D6C2" : "#E1F0F8",
      fogHex: isNight ? "#192A3B" : isSunset ? "#F7E5D8" : "#EEF6FA",
      ambientColor: isNight ? "#CFE4F2" : "#F9FCFF",
      ambientIntensity: isNight ? 0.7 : 0.82,
      sunColor: isNight ? "#D6ECFF" : isSunset ? "#F7C59F" : "#FFFFFF",
      sunIntensity: isNight ? 0.98 : 1.22,
      sunPosition: [14, 21, 10],
      floorHex: isNight ? "#334452" : "#ECE7DF",
      floorTileHex: isNight ? "#3E5263" : "#E1DAD0",
      wallHex: isNight ? "#243340" : "#F8FAFC",
      podiumHex: isNight ? "#465969" : "#D5C8B8",
      glowStripHex: "#5FA8D3",
    };
  }

  if (mapTheme === "space_station") {
    const isNight = timeOfDay === "studio_night";
    // Đấu trường & Trạm Công nghệ: Xanh Sapphire đại dương sáng rõ (không đen tối)
    return {
      accentHex: accent,
      secondaryHex: secondary,
      skyTopHex: isNight ? "#152638" : "#234969",
      fogHex: "#316085",
      ambientColor: "#DCF2F9",
      ambientIntensity: 0.78,
      sunColor: "#F4FAFF",
      sunIntensity: 1.24,
      sunPosition: [10, 20, 12],
      floorHex: "#264158",
      floorTileHex: "#31526E",
      wallHex: "#1E3549",
      podiumHex: "#2E506B",
      glowStripHex: "#38BDF8",
    };
  }

  if (mapTheme === "creative_park") {
    const isNight = timeOfDay === "studio_night";
    const isSunset = timeOfDay === "sunset";
    return {
      accentHex: accent,
      secondaryHex: secondary,
      skyTopHex: isNight ? "#162A3A" : isSunset ? "#FFE0BE" : "#D4EFFC",
      fogHex: isNight ? "#1B3244" : isSunset ? "#FFF0DE" : "#E8F6FE",
      ambientColor: isNight ? "#B8DCE8" : isSunset ? "#FEF3C7" : "#FFFDF7",
      ambientIntensity: isNight ? 0.68 : 0.78,
      sunColor: isNight ? "#C7E9FF" : isSunset ? "#FDBA74" : "#FFFBF0",
      sunIntensity: isNight ? 0.92 : isSunset ? 1.18 : 1.26,
      sunPosition: isSunset ? [-14, 12, 12] : [12, 20, 12],
      floorHex: isNight ? "#335C4C" : "#82C686",
      floorTileHex: isNight ? "#3E6E5B" : "#93D397",
      wallHex: isNight ? "#2B3C48" : "#FAF8F3",
      podiumHex: isNight ? "#3C505C" : "#DFBA94",
      glowStripHex: accent,
    };
  }

  // Mặc định: Japandi Warm Oak & Cream Coding Sanctuary
  if (timeOfDay === "studio_night") {
    return {
      accentHex: accent,
      secondaryHex: secondary,
      skyTopHex: "#182838",
      fogHex: "#1D3042",
      ambientColor: "#D8ECEF",
      ambientIntensity: 0.7,
      sunColor: "#FFF5E4",
      sunIntensity: 1.05,
      sunPosition: [10, 18, 10],
      floorHex: "#384A57",
      floorTileHex: "#445968",
      wallHex: "#263541",
      podiumHex: "#4B5D67",
      glowStripHex: "#38BDF8",
    };
  }

  if (timeOfDay === "sunset") {
    return {
      accentHex: accent,
      secondaryHex: secondary,
      skyTopHex: "#FDE2C4",
      fogHex: "#FFF1E2",
      ambientColor: "#FEF3C7",
      ambientIntensity: 0.78,
      sunColor: "#FDBA74",
      sunIntensity: 1.22,
      sunPosition: [-12, 14, 12],
      floorHex: "#EBD5B9",
      floorTileHex: "#E1C7A6",
      wallHex: "#FAF6EE",
      podiumHex: "#D5B594",
      glowStripHex: accent,
    };
  }

  // Sáng Studio Japandi: Trời xanh phấn nhẹ, sàn gỗ sồi sáng ấm, tường kem bơ
  return {
    accentHex: accent,
    secondaryHex: secondary,
    skyTopHex: "#D6EEFA",
    fogHex: "#ECF7FC",
    ambientColor: "#FFFDF9",
    ambientIntensity: 0.78,
    sunColor: "#FFF9EE",
    sunIntensity: 1.24,
    sunPosition: [12, 20, 12],
    floorHex: "#EADBC6",
    floorTileHex: "#DEC9AE",
    wallHex: "#F4F1EA",
    podiumHex: "#D5B897",
    glowStripHex: accent,
  };
}
