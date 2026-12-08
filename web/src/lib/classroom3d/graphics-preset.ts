import type { GraphicsQuality } from "./types";

export interface GraphicsPresetConfig {
  quality: GraphicsQuality;
  label: string;
  shortLabel: string;
  badgeEmoji: string;
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: 512 | 1024 | 2048;
  /** Cường độ phản xạ môi trường dịu mắt (không làm chói xanh mặt sàn ở góc Isometric) */
  envIntensity: number;
  enableGlslSkyAndOcean: boolean;
  enablePbrMaterials: boolean;
  /** Tắt chùm tia nón chắn trước camera để hình ảnh trong trẻo, không chớp nháy */
  enableVolumetricSunShafts: boolean;
  enableViceCoastline: boolean;
  toneMappingExposure: number;
}

export const GRAPHICS_QUALITY_ORDER: GraphicsQuality[] = [
  "low",
  "balanced",
  "high",
  "ultra",
];

export function nextGraphicsQuality(current: GraphicsQuality): GraphicsQuality {
  const idx = GRAPHICS_QUALITY_ORDER.indexOf(current);
  if (idx < 0) return "ultra";
  return GRAPHICS_QUALITY_ORDER[(idx + 1) % GRAPHICS_QUALITY_ORDER.length];
}

/**
 * Cấu hình đồ họa 4 cấp độ — chống chớp nháy (Zero-Flicker), chạy 100% trên GPU trình duyệt,
 * 0% CPU / 0 MB RAM trên Render Free.
 */
export function getGraphicsPresetConfig(
  quality: GraphicsQuality
): GraphicsPresetConfig {
  switch (quality) {
    case "low":
      return {
        quality: "low",
        label: "⚡ Tiết kiệm FPS",
        shortLabel: "Tiết kiệm",
        badgeEmoji: "⚡",
        dpr: [0.85, 1],
        shadows: false,
        shadowMapSize: 512,
        envIntensity: 0,
        enableGlslSkyAndOcean: false,
        enablePbrMaterials: false,
        enableVolumetricSunShafts: false,
        enableViceCoastline: false,
        toneMappingExposure: 1.0,
      };
    case "balanced":
      return {
        quality: "balanced",
        label: "⚖️ Cân bằng",
        shortLabel: "Cân bằng",
        badgeEmoji: "⚖️",
        dpr: [1, 1.35],
        shadows: true,
        shadowMapSize: 1024,
        envIntensity: 0.2,
        enableGlslSkyAndOcean: true,
        enablePbrMaterials: true,
        enableVolumetricSunShafts: false,
        enableViceCoastline: true,
        toneMappingExposure: 1.02,
      };
    case "high":
      return {
        quality: "high",
        label: "✨ Cao (HD)",
        shortLabel: "Cao HD",
        badgeEmoji: "✨",
        dpr: [1.25, 1.75],
        shadows: true,
        shadowMapSize: 2048,
        envIntensity: 0.26,
        enableGlslSkyAndOcean: true,
        enablePbrMaterials: true,
        enableVolumetricSunShafts: false,
        enableViceCoastline: true,
        toneMappingExposure: 1.04,
      };
    case "ultra":
    default:
      return {
        quality: "ultra",
        label: "🔥 Ultra (Sắc nét)",
        shortLabel: "Ultra HD",
        badgeEmoji: "🔥",
        dpr: [1.5, 2],
        shadows: true,
        shadowMapSize: 2048,
        envIntensity: 0.32,
        enableGlslSkyAndOcean: true,
        enablePbrMaterials: true,
        enableVolumetricSunShafts: false,
        enableViceCoastline: true,
        toneMappingExposure: 1.05,
      };
  }
}
