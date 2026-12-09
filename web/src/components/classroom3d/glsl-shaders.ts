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
  shoreHalfWidth: number,
  shoreHalfDepth: number = shoreHalfWidth
): THREE.ShaderMaterial {
  const isSunset = timeOfDay === "sunset";
  const isNight = timeOfDay === "studio_night";
  const cornerRadius = Math.min(
    shoreHalfWidth * 0.34,
    shoreHalfDepth * 0.34,
    11.2
  );

  return new THREE.ShaderMaterial({
    transparent: false,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1.0 },
      uShoreHalfSize: {
        value: new THREE.Vector2(shoreHalfWidth, shoreHalfDepth),
      },
      uCornerRadius: { value: cornerRadius },
      uLagoonColor: {
        value: new THREE.Color(
          isNight ? "#1E788F" : isSunset ? "#45D4C6" : "#56E6D6"
        ),
      },
      uShallowColor: {
        value: new THREE.Color(
          isNight ? "#16607C" : isSunset ? "#2AB3BD" : "#28C3D4"
        ),
      },
      uMidOceanColor: {
        value: new THREE.Color(
          isNight ? "#0E4263" : isSunset ? "#1D7FA3" : "#188FC2"
        ),
      },
      uDeepColor: {
        value: new THREE.Color(
          isNight ? "#0A2842" : isSunset ? "#15527C" : "#116699"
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
      uniform float uOpacity;
      uniform vec2 uShoreHalfSize;
      uniform float uCornerRadius;
      uniform vec3 uLagoonColor;
      uniform vec3 uShallowColor;
      uniform vec3 uMidOceanColor;
      uniform vec3 uDeepColor;
      uniform vec3 uFogColor;

      varying vec3 vWorldPos;

      float sdRoundedBox(vec2 p, vec2 b, float r) {
        vec2 q = abs(p) - b + r;
        return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
      }

      void main() {
        vec2 p = vWorldPos.xz;

        // Đường bờ biển uốn lượn tự nhiên ôm sát cả 4 bờ cát vàng & 4 mũi đảo bo tròn
        float organicCurve =
          sin(p.x * 0.075) * 0.62 +
          cos(p.y * 0.085) * 0.62 +
          sin((p.x + p.y) * 0.045) * 0.42;
        float shoreDist = sdRoundedBox(p, uShoreHalfSize, uCornerRadius) - organicCurve;

        // 4 tầng sắc nước biển nhiệt đới trong vắt từ vịnh cát nông ra khơi xa (0 nhiễu pixel!)
        float lagoonToShallow = smoothstep(-0.4, 5.8, shoreDist);
        float shallowToMid = smoothstep(4.8, 22.0, shoreDist);
        float midToDeep = smoothstep(18.0, 68.0, shoreDist);

        vec3 col = mix(uLagoonColor, uShallowColor, lagoonToShallow);
        col = mix(col, uMidOceanColor, shallowToMid);
        col = mix(col, uDeepColor, midToDeep);

        // Vân nắng lung linh đáy rạn cát nông (tần số thấp cực êm, 0 chớp nháy ở mọi góc zoom)
        float reefMask = (1.0 - smoothstep(0.5, 14.5, shoreDist)) * smoothstep(-2.0, 0.2, shoreDist);
        float c1 = sin(p.x * 0.62 + uTime * 0.65) * cos(p.y * 0.58 - uTime * 0.55);
        float c2 = sin((p.x - p.y) * 0.46 + uTime * 0.48);
        float reefCaustic = smoothstep(0.12, 0.88, (c1 + c2) * 0.5 + 0.5);
        col += vec3(0.11, 0.23, 0.21) * reefCaustic * reefMask * 0.44;

        // Gợn sóng lượn đại dương chậm rãi hướng vào bờ
        float gentleSwell = sin(shoreDist * 0.46 + uTime * 0.85 + sin(p.x * 0.07 + p.y * 0.07) * 1.35);
        col += vec3(0.028, 0.056, 0.07) * gentleSwell * (1.0 - midToDeep * 0.55);

        // 2 dải sóng bạc đầu nối tiếp nhau vỗ êm ái vào bờ cát vàng 360°
        float waveCycle1 = fract(uTime * 0.19);
        float waveCycle2 = fract(uTime * 0.19 + 0.5);
        float wavePos1 = mix(6.4, 0.18, waveCycle1);
        float wavePos2 = mix(6.4, 0.18, waveCycle2);
        float waveEnv1 = sin(waveCycle1 * 3.14159265);
        float waveEnv2 = sin(waveCycle2 * 3.14159265);

        float wobble = sin(p.x * 0.21 + uTime * 0.65) * 0.22 + cos(p.y * 0.23 - uTime * 0.6) * 0.22;
        float surf1 = exp(-pow((shoreDist - wavePos1 + wobble) * 1.22, 2.0)) * waveEnv1;
        float surf2 = exp(-pow((shoreDist - wavePos2 - wobble * 0.8) * 1.22, 2.0)) * waveEnv2;

        // Viền bọt trắng mịn liếm sát mép cát ướt
        float swashPos = 0.22 + sin(uTime * 1.05 + p.x * 0.14 + p.y * 0.14) * 0.26;
        float swashFoam = exp(-pow((shoreDist - swashPos) * 1.85, 2.0)) * 0.72;

        float totalFoam = clamp((surf1 + surf2) * 0.54 + swashFoam, 0.0, 0.84);
        totalFoam *= smoothstep(-1.4, -0.1, shoreDist) * (1.0 - smoothstep(7.0, 9.5, shoreDist));
        col = mix(col, vec3(0.95, 0.99, 1.0), totalFoam);

        float fogFactor = smoothstep(72.0, 168.0, max(shoreDist, 0.0));
        col = mix(col, uFogColor, fogFactor);

        gl_FragColor = vec4(col, uOpacity);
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
