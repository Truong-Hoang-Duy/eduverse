"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { memo, useEffect, useMemo } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

import { getGraphicsPresetConfig } from "@/lib/classroom3d/graphics-preset";
import type { GraphicsQuality, TimeOfDay } from "@/lib/classroom3d/types";

const StylizedCinemaGradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uSaturation: { value: 1.08 },
    uContrast: { value: 1.045 },
    uVignette: { value: 0.11 },
    uWarmTint: { value: new THREE.Vector3(1.015, 1.005, 0.985) },
    uShadowLift: { value: new THREE.Vector3(0.008, 0.014, 0.022) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uVignette;
    uniform vec3 uWarmTint;
    uniform vec3 uShadowLift;

    varying vec2 vUv;

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = max(texel.rgb, vec3(0.0));

      // Nâng nhẹ vùng tối bằng sắc xanh đại dương dịu mắt + ánh nắng ấm ở vùng sáng (Split-Toning kiểu Nintendo / Play Together)
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float shadowMask = 1.0 - smoothstep(0.0, 0.42, luma);
      float highlightMask = smoothstep(0.35, 1.0, luma);
      col += uShadowLift * shadowMask;
      col = mix(col, col * uWarmTint, highlightMask * 0.65);

      // Tăng độ tươi tắn màu sắc vừa phải (không bị gắt neon)
      float newLuma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(newLuma), col, uSaturation);

      // Độ tương phản phim êm ái quanh điểm giữa 0.18 (Linear HDR space trước OutputPass)
      col = max(vec3(0.0), (col - 0.18) * uContrast + 0.18);

      // Viền quang học Vignette siêu nhẹ tôn trọng tâm khung hình
      vec2 centered = vUv - 0.5;
      float vig = 1.0 - dot(centered, centered) * uVignette * 1.8;
      col *= clamp(vig, 0.84, 1.0);

      gl_FragColor = vec4(col, texel.a);
    }
  `,
};

/**
 * Pipeline Hậu kỳ Điện ảnh (Native Three.js r187 Post-Processing):
 * - Khung đệm HDR HalfFloat 16-bit kèm khử răng cưa phần cứng 4x MSAA (`samples: 4` -> chữ và cạnh sắc lẹm!)
 * - `UnrealBloomPass` (Selective HDR Mipmap Bloom): đèn lồng, biển Neon, tia nắng mặt biển, cần câu thần thoại & cá đột biến tỏa quầng sáng thật
 * - `StylizedCinemaGradeShader`: cân chỉnh màu sắc trong trẻo ấm áp chuẩn game console
 * - `OutputPass`: chuyển đổi ACES Filmic ToneMapping + sRGB chuẩn xác
 */
export const CinematicPostFX3D = memo(function CinematicPostFX3D({
  graphicsQuality,
  timeOfDay,
}: {
  graphicsQuality: GraphicsQuality;
  timeOfDay: TimeOfDay;
}) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const preset = getGraphicsPresetConfig(graphicsQuality);

  const pipeline = useMemo(() => {
    if (!preset.enablePostProcessing) return null;

    const dpr = gl.getPixelRatio();
    const width = Math.max(1, Math.floor(size.width * dpr));
    const height = Math.max(1, Math.floor(size.height * dpr));

    const renderTarget = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType,
      colorSpace: THREE.LinearSRGBColorSpace,
      samples: graphicsQuality === "ultra" ? 4 : 2,
      depthBuffer: true,
      stencilBuffer: false,
    });

    const composer = new EffectComposer(gl, renderTarget);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    let bloomPass: UnrealBloomPass | null = null;
    if (preset.enableBloom) {
      // Ngưỡng HDR >= 0.92 giúp ban ngày tường trắng không bị lóa, chỉ vật thể phát sáng & ánh kim lấp lánh mới tỏa hào quang!
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, size.width), Math.max(1, size.height)),
        preset.bloomStrength,
        0.56,
        0.92
      );
      composer.addPass(bloomPass);
    }

    const gradePass = new ShaderPass(StylizedCinemaGradeShader);
    composer.addPass(gradePass);

    const outputPass = new OutputPass();
    composer.addPass(outputPass);

    return { composer, renderTarget, bloomPass, gradePass };
    // Khởi tạo lại khi bật/tắt preset hoặc đổi scene/camera; kích thước cập nhật ở useEffect riêng bên dưới.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    camera,
    gl,
    graphicsQuality,
    preset.bloomStrength,
    preset.enableBloom,
    preset.enablePostProcessing,
    scene,
  ]);

  useEffect(() => {
    if (!pipeline) return;
    pipeline.composer.setPixelRatio(gl.getPixelRatio());
    pipeline.composer.setSize(size.width, size.height);
    if (pipeline.bloomPass) {
      pipeline.bloomPass.resolution.set(size.width, size.height);
    }
  }, [gl, pipeline, size.height, size.width]);

  useEffect(() => {
    if (!pipeline) return;
    const isSunset = timeOfDay === "sunset";
    const isNight = timeOfDay === "studio_night";

    if (pipeline.bloomPass) {
      pipeline.bloomPass.strength = isNight
        ? preset.bloomStrength * 1.38
        : isSunset
          ? preset.bloomStrength * 1.18
          : preset.bloomStrength;
      pipeline.bloomPass.threshold = isNight ? 0.78 : isSunset ? 0.86 : 0.93;
    }

    const uniforms = pipeline.gradePass.uniforms;
    uniforms.uWarmTint.value.set(
      isSunset ? 1.045 : isNight ? 0.98 : 1.016,
      isSunset ? 1.005 : isNight ? 0.995 : 1.006,
      isSunset ? 0.96 : isNight ? 1.035 : 0.988
    );
    uniforms.uSaturation.value = isNight ? 1.12 : isSunset ? 1.1 : 1.08;
  }, [pipeline, preset.bloomStrength, timeOfDay]);

  useEffect(() => {
    return () => {
      if (pipeline) {
        pipeline.composer.dispose();
        pipeline.renderTarget.dispose();
      }
    };
  }, [pipeline]);

  // Priority = 1 khi bật Post-Processing để EffectComposer đảm nhiệm xuất khung hình cuối cùng
  useFrame(
    (_, delta) => {
      if (pipeline) {
        pipeline.composer.render(delta);
      }
    },
    preset.enablePostProcessing ? 1 : 0
  );

  return null;
});
