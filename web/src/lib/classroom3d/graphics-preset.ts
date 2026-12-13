import type { GraphicsQuality } from "./types";

export interface GraphicsPresetConfig {
  quality: GraphicsQuality;
  label: string;
  shortLabel: string;
  badgeEmoji: string;
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: 512 | 1024 | 2048;
  /** Bán kính vùng bóng đổ bám theo nhân vật (m) — thu gọn giúp mật độ điểm ảnh bóng nét gấp 9 lần! */
  shadowFollowRadius: number;
  /** Cường độ phản xạ môi trường HDRI dịu mắt */
  envIntensity: number;
  enableGlslSkyAndOcean: boolean;
  /** Số lưới chia mặt biển 3D Gerstner Waves */
  oceanSubdivisions: number;
  enablePbrMaterials: boolean;
  /** Tắt chùm tia nón chắn trước camera để hình ảnh trong trẻo, không chớp nháy */
  enableVolumetricSunShafts: boolean;
  enableViceCoastline: boolean;
  /** Hậu kỳ điện ảnh: HalfFloat MSAA 4x + Selective HDR Bloom + Stylized Filmic Color Grading */
  enablePostProcessing: boolean;
  enableBloom: boolean;
  bloomStrength: number;
  /** Bóng nắng tán xạ mềm PCSS (Percentage-Closer Soft Shadows) */
  enableSoftShadows: boolean;
  /** Hạt bụi nắng / đom đóm đêm GPU 1 Draw Call */
  enableAtmosphericSparkles: boolean;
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
 * Cấu hình đồ họa 4 cấp độ — Thế hệ mới (Cinematic Stylized PBR + HDR Bloom + PCSS Soft Shadows + 3D Gerstner Ocean),
 * chạy 100% trên GPU trình duyệt, 0% tải máy chủ.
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
        shadowFollowRadius: 44,
        envIntensity: 0,
        enableGlslSkyAndOcean: false,
        oceanSubdivisions: 16,
        enablePbrMaterials: false,
        enableVolumetricSunShafts: false,
        enableViceCoastline: false,
        enablePostProcessing: false,
        enableBloom: false,
        bloomStrength: 0,
        enableSoftShadows: false,
        enableAtmosphericSparkles: false,
        toneMappingExposure: 1.0,
      };
    case "balanced":
      return {
        quality: "balanced",
        label: "⚖️ Cân bằng",
        shortLabel: "Cân bằng",
        badgeEmoji: "⚖️",
        dpr: [1, 1.4],
        shadows: true,
        shadowMapSize: 1024,
        shadowFollowRadius: 42,
        envIntensity: 0.24,
        enableGlslSkyAndOcean: true,
        oceanSubdivisions: 72,
        enablePbrMaterials: true,
        enableVolumetricSunShafts: false,
        enableViceCoastline: true,
        enablePostProcessing: false,
        enableBloom: false,
        bloomStrength: 0,
        enableSoftShadows: false,
        enableAtmosphericSparkles: true,
        toneMappingExposure: 1.03,
      };
    case "high":
      return {
        quality: "high",
        label: "✨ Cao (HD Cinema)",
        shortLabel: "Cao HD",
        badgeEmoji: "✨",
        dpr: [1.25, 1.85],
        shadows: true,
        shadowMapSize: 2048,
        shadowFollowRadius: 38,
        envIntensity: 0.3,
        enableGlslSkyAndOcean: true,
        oceanSubdivisions: 120,
        enablePbrMaterials: true,
        enableVolumetricSunShafts: false,
        enableViceCoastline: true,
        enablePostProcessing: true,
        enableBloom: true,
        bloomStrength: 0.24,
        enableSoftShadows: true,
        enableAtmosphericSparkles: true,
        toneMappingExposure: 1.05,
      };
    case "ultra":
    default:
      return {
        quality: "ultra",
        label: "🔥 Ultra Cinema",
        shortLabel: "Ultra HD",
        badgeEmoji: "🔥",
        dpr: [1.5, 2],
        shadows: true,
        shadowMapSize: 2048,
        shadowFollowRadius: 36,
        envIntensity: 0.36,
        enableGlslSkyAndOcean: true,
        oceanSubdivisions: 144,
        enablePbrMaterials: true,
        enableVolumetricSunShafts: false,
        enableViceCoastline: true,
        enablePostProcessing: true,
        enableBloom: true,
        bloomStrength: 0.32,
        enableSoftShadows: true,
        enableAtmosphericSparkles: true,
        toneMappingExposure: 1.06,
      };
  }
}
