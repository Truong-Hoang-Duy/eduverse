"use client";

import * as THREE from "three";

import type { TimeOfDay } from "@/lib/classroom3d/types";

export function getSunDirectionForTime(timeOfDay: TimeOfDay): THREE.Vector3 {
  if (timeOfDay === "sunset") {
    return new THREE.Vector3(-0.62, 0.26, -0.74).normalize();
  }
  if (timeOfDay === "studio_night") {
    return new THREE.Vector3(0.45, 0.52, -0.72).normalize();
  }
  return new THREE.Vector3(0.48, 0.58, -0.66).normalize();
}

/**
 * 1. GLSL BẦU TRỜI KHÍ QUYỂN ÊM DỊU + MÂY MỊN (0 hạt nhiễu chớp nháy!)
 */
export function createViceAtmosphericSkyMaterial(
  timeOfDay: TimeOfDay
): THREE.ShaderMaterial {
  const isSunset = timeOfDay === "sunset";
  const isNight = timeOfDay === "studio_night";

  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: getSunDirectionForTime(timeOfDay) },
      uZenithColor: {
        value: new THREE.Color(
          isNight ? "#0F243E" : isSunset ? "#3566A8" : "#3592E6"
        ),
      },
      uMidSkyColor: {
        value: new THREE.Color(
          isNight ? "#1F446E" : isSunset ? "#DF7B92" : "#78C9F8"
        ),
      },
      uHorizonColor: {
        value: new THREE.Color(
          isNight ? "#355E85" : isSunset ? "#FFB67D" : "#DCF4FF"
        ),
      },
      uSunGlowColor: {
        value: new THREE.Color(
          isNight ? "#BAE6FD" : isSunset ? "#FF8A5B" : "#FFF4CC"
        ),
      },
      uCloudLitColor: {
        value: new THREE.Color(
          isNight ? "#6D9DC5" : isSunset ? "#FFDAB5" : "#FFFFFF"
        ),
      },
      uCloudShadowColor: {
        value: new THREE.Color(
          isNight ? "#1E3856" : isSunset ? "#A86C8C" : "#C4E0F2"
        ),
      },
      uIsNight: { value: isNight ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uZenithColor;
      uniform vec3 uMidSkyColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunGlowColor;
      uniform vec3 uCloudLitColor;
      uniform vec3 uCloudShadowColor;
      uniform float uIsNight;

      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = rot * p * 2.02;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -0.2, 1.0);

        float upperMix = smoothstep(0.18, 0.88, max(h, 0.0));
        float lowerMix = smoothstep(0.0, 0.28, max(h, 0.0));
        vec3 sky = mix(uHorizonColor, uMidSkyColor, lowerMix);
        sky = mix(sky, uZenithColor, upperMix);

        float sunAlignment = max(dot(dir, normalize(uSunDir)), 0.0);
        sky += uSunGlowColor * pow(sunAlignment, 5.0) * 0.32;

        if (dir.y > 0.05) {
          vec2 cloudUv = dir.xz / (dir.y + 0.2) * 0.95 + vec2(uTime * 0.006, uTime * 0.003);
          float n = fbm(cloudUv);
          float density = smoothstep(0.5, 0.82, n);
          vec3 cloudCol = mix(uCloudShadowColor, uCloudLitColor, smoothstep(0.45, 0.85, n));
          float horizonFade = smoothstep(0.05, 0.25, dir.y);
          sky = mix(sky, cloudCol, density * horizonFade * (1.0 - uIsNight * 0.5));
        }

        float sunDisc = smoothstep(0.9985, 0.9995, sunAlignment);
        sky += vec3(1.0, 0.97, 0.9) * sunDisc * (1.1 - uIsNight * 0.5);

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
}

/**
 * 2. GLSL BIỂN XANH ÊM DỊU CHỐNG CHỚP NHÁY TUYỆT ĐỐI (ZERO-FLICKER SILKY COASTAL OCEAN)
 * Đã loại bỏ 100% hạt kim tuyến tần số cao `pow(220)` gây chớp trắng mắt khi nhìn từ trên cao!
 */
export function createGerstnerOceanMaterial(
  timeOfDay: TimeOfDay,
  beachRadius: number
): THREE.ShaderMaterial {
  const isSunset = timeOfDay === "sunset";
  const isNight = timeOfDay === "studio_night";

  return new THREE.ShaderMaterial({
    transparent: false,
    uniforms: {
      uTime: { value: 0 },
      uBeachRadius: { value: beachRadius },
      uShallowColor: {
        value: new THREE.Color(
          isNight ? "#16607C" : isSunset ? "#2FB5B8" : "#35C9D1"
        ),
      },
      uMidOceanColor: {
        value: new THREE.Color(
          isNight ? "#0E4263" : isSunset ? "#1F7EA3" : "#1B96C4"
        ),
      },
      uDeepColor: {
        value: new THREE.Color(
          isNight ? "#0A2842" : isSunset ? "#16547D" : "#136C9E"
        ),
      },
      uFogColor: {
        value: new THREE.Color(
          isNight ? "#1D3042" : isSunset ? "#FAD8C0" : "#DCF4FF"
        ),
      },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uBeachRadius;
      uniform vec3 uShallowColor;
      uniform vec3 uMidOceanColor;
      uniform vec3 uDeepColor;
      uniform vec3 uFogColor;

      varying vec3 vWorldPos;

      void main() {
        float dist = length(vWorldPos.xz);

        // Chuyển sắc độ sâu biển êm ái từ bờ cát vàng ra khơi xa (0 nhiễu pixel!)
        float shallowToMid = smoothstep(uBeachRadius + 1.0, uBeachRadius + 18.0, dist);
        float midToDeep = smoothstep(uBeachRadius + 16.0, uBeachRadius + 58.0, dist);
        vec3 col = mix(uShallowColor, uMidOceanColor, shallowToMid);
        col = mix(col, uDeepColor, midToDeep);

        // Gợn sóng dài cực êm và chậm (tần số thấp nên KHÔNG BAO GIỜ chớp màn hình)
        float gentleSwell = sin(dist * 0.42 - uTime * 0.75 + sin(vWorldPos.x * 0.08) * 1.5);
        col += vec3(0.03, 0.06, 0.07) * gentleSwell * (1.0 - midToDeep * 0.5);

        // 1 dải bọt sóng mềm mại vỗ nhẹ sát mép bãi cát
        float shoreDist = dist - (uBeachRadius + 2.1);
        float foamLine = exp(-pow((shoreDist - sin(uTime * 0.9) * 0.35) * 1.6, 2.0));
        col = mix(col, vec3(0.92, 0.98, 1.0), clamp(foamLine * 0.55, 0.0, 0.6));

        float fogFactor = smoothstep(uBeachRadius + 65.0, uBeachRadius + 145.0, dist);
        col = mix(col, uFogColor, fogFactor);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * 3. GLSL NƯỚC HỒ BƠI TRONG VẮT ÊM MẮT (0 rung đỉnh, vân sáng đáy hồ chuyển động chậm dịu)
 */
export function createCausticPoolWaterMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        vec2 p = vWorldPos.xz * 0.55;
        float w1 = sin(p.x * 2.2 + uTime * 0.8) * cos(p.y * 2.0 - uTime * 0.65);
        float w2 = sin((p.x + p.y) * 1.8 - uTime * 0.7);
        float softCaustic = smoothstep(0.15, 0.95, (w1 + w2) * 0.5 + 0.5);

        vec3 aquaBase = mix(vec3(0.08, 0.72, 0.88), vec3(0.18, 0.85, 0.93), vUv.y);
        vec3 col = aquaBase + vec3(0.22, 0.45, 0.48) * softCaustic * 0.28;

        float border = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
        float edgeGlow = 1.0 - smoothstep(0.0, 0.04, border);
        col = mix(col, vec3(0.88, 0.98, 1.0), edgeGlow * 0.4);

        gl_FragColor = vec4(col, 0.86);
      }
    `,
  });
}
