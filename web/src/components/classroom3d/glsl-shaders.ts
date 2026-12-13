"use client";

import * as THREE from "three";

import type { TimeOfDay } from "@/lib/classroom3d/types";

export function getSunDirectionForTime(timeOfDay: TimeOfDay): THREE.Vector3 {
  if (timeOfDay === "sunset") {
    return new THREE.Vector3(-0.62, 0.24, -0.74).normalize();
  }
  if (timeOfDay === "studio_night") {
    return new THREE.Vector3(0.45, 0.52, -0.72).normalize();
  }
  return new THREE.Vector3(0.48, 0.58, -0.66).normalize();
}

/**
 * 1. GLSL BẦU TRỜI TÁN XẠ KHÍ QUYỂN RAYLEIGH/MIE + MÂY TẦNG VIỀN NẮNG BẠC & SAO ĐÊM LẤP LÁNH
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
          isNight ? "#0B1D36" : isSunset ? "#2E5B9E" : "#2684DF"
        ),
      },
      uMidSkyColor: {
        value: new THREE.Color(
          isNight ? "#193B63" : isSunset ? "#E4748D" : "#6CC4F7"
        ),
      },
      uHorizonColor: {
        value: new THREE.Color(
          isNight ? "#2D557D" : isSunset ? "#FFB173" : "#DFF6FF"
        ),
      },
      uSunGlowColor: {
        value: new THREE.Color(
          isNight ? "#BAE6FD" : isSunset ? "#FF8450" : "#FFF3C4"
        ),
      },
      uCloudLitColor: {
        value: new THREE.Color(
          isNight ? "#6D9DC5" : isSunset ? "#FFE0BE" : "#FFFFFF"
        ),
      },
      uCloudShadowColor: {
        value: new THREE.Color(
          isNight ? "#1B3350" : isSunset ? "#9D6185" : "#BADAF0"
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
        vec3 sunD = normalize(uSunDir);
        float h = clamp(dir.y, -0.2, 1.0);

        float upperMix = smoothstep(0.16, 0.88, max(h, 0.0));
        float lowerMix = smoothstep(0.0, 0.26, max(h, 0.0));
        vec3 sky = mix(uHorizonColor, uMidSkyColor, lowerMix);
        sky = mix(sky, uZenithColor, upperMix);

        // Quầng tán xạ khí quyển Mie ấm áp quanh mặt trời / mặt trăng
        float sunAlignment = max(dot(dir, sunD), 0.0);
        sky += uSunGlowColor * pow(sunAlignment, 4.5) * 0.34;
        sky += uSunGlowColor * pow(sunAlignment, 22.0) * 0.24;

        // Sao đêm lấp lánh dịu khi bật chế độ Đêm Studio
        if (uIsNight > 0.5 && dir.y > 0.08) {
          vec2 starGrid = floor(dir.xz / (dir.y + 0.35) * 145.0);
          float starSeed = hash(starGrid);
          if (starSeed > 0.992) {
            float twinkle = 0.55 + 0.45 * sin(uTime * 2.4 + starSeed * 90.0);
            sky += vec3(0.85, 0.94, 1.0) * twinkle * smoothstep(0.08, 0.35, dir.y);
          }
        }

        // Mây khối Cumulus đa tầng có viền nắng bạc (Silver-Lining Rim)
        if (dir.y > 0.04) {
          vec2 cloudUv = dir.xz / (dir.y + 0.2) * 0.92 + vec2(uTime * 0.006, uTime * 0.0028);
          float n = fbm(cloudUv);
          float detail = fbm(cloudUv * 2.3 - vec2(uTime * 0.004, 0.0));
          float shape = n * 0.76 + detail * 0.24;
          float density = smoothstep(0.49, 0.81, shape);

          vec3 cloudCol = mix(uCloudShadowColor, uCloudLitColor, smoothstep(0.44, 0.84, shape));
          float silverRim = (1.0 - density) * smoothstep(0.42, 0.58, shape) * pow(sunAlignment, 3.0);
          cloudCol += uSunGlowColor * silverRim * 0.85;

          float horizonFade = smoothstep(0.04, 0.24, dir.y);
          sky = mix(sky, cloudCol, density * horizonFade * (1.0 - uIsNight * 0.48));
        }

        // Đĩa mặt trời phát sáng HDR nhẹ để ăn khớp với UnrealBloomPass
        float sunDisc = smoothstep(0.9983, 0.9995, sunAlignment);
        sky += vec3(1.28, 1.18, 1.02) * sunDisc * (1.15 - uIsNight * 0.55);

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
}

/**
 * 2. GLSL ĐẠI DƯƠNG 3D THẾ HỆ MỚI (3D GERSTNER WAVES + FRESNEL SKY REFLECTION + SUBSURFACE SCATTERING + SILKY SUN PATH)
 * - Có sóng nổi 3D thật ngoài khơi (tự êm dần khi vào bờ cát để không hở mép bãi biển)
 * - Phản chiếu bầu trời theo góc nhìn Schlick Fresnel + tán xạ ngọc lục bảo xuyên đỉnh sóng
 * - Vệt nắng vàng óng mượt mà (exponent rộng 26.0 -> 0 hạt kim tuyến chớp nháy!)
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
      uSunDir: { value: getSunDirectionForTime(timeOfDay) },
      uShoreHalfSize: {
        value: new THREE.Vector2(shoreHalfWidth, shoreHalfDepth),
      },
      uCornerRadius: { value: cornerRadius },
      uLagoonColor: {
        value: new THREE.Color(
          isNight ? "#1E788F" : isSunset ? "#45D4C6" : "#52EBDC"
        ),
      },
      uShallowColor: {
        value: new THREE.Color(
          isNight ? "#16607C" : isSunset ? "#2AB3BD" : "#22C4D8"
        ),
      },
      uMidOceanColor: {
        value: new THREE.Color(
          isNight ? "#0E4263" : isSunset ? "#1B7BA1" : "#138CC2"
        ),
      },
      uDeepColor: {
        value: new THREE.Color(
          isNight ? "#08243D" : isSunset ? "#134B75" : "#0C5C8F"
        ),
      },
      uSkyReflectColor: {
        value: new THREE.Color(
          isNight ? "#285078" : isSunset ? "#FFAE7A" : "#AEE3FF"
        ),
      },
      uSunGlintColor: {
        value: new THREE.Color(
          isNight ? "#BAE6FD" : isSunset ? "#FFB26B" : "#FFF3C4"
        ),
      },
      uFogColor: {
        value: new THREE.Color(
          isNight ? "#1D3042" : isSunset ? "#FAD8C0" : "#DCF4FF"
        ),
      },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uShoreHalfSize;
      uniform float uCornerRadius;

      varying vec3 vWorldPos;
      varying vec3 vWaveNormal;
      varying float vWaveHeight;

      float sdRoundedBox(vec2 p, vec2 b, float r) {
        vec2 q = abs(p) - b + r;
        return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
      }

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vec2 p = wp.xz;

        // Giảm dần biên độ sóng 3D khi vào gần bờ cát vàng để mép nước luôn khít 100%
        float shoreDist = sdRoundedBox(p, uShoreHalfSize, uCornerRadius);
        float deepMask = smoothstep(2.0, 18.0, shoreDist) * (1.0 - smoothstep(180.0, 340.0, shoreDist));

        float phase1 = dot(p, vec2(0.085, 0.065)) + uTime * 1.15;
        float phase2 = dot(p, vec2(-0.062, 0.095)) + uTime * 0.92;
        float phase3 = dot(p, vec2(0.13, -0.11)) + uTime * 1.48;

        float h = (sin(phase1) * 0.19 + sin(phase2) * 0.14 + cos(phase3) * 0.07) * deepMask;
        wp.y += h;

        // Pháp tuyến giải tích của mặt sóng 3D dùng cho phản chiếu Fresnel & ánh nắng
        float dHx = (cos(phase1) * 0.085 * 0.19 + cos(phase2) * (-0.062) * 0.14 - sin(phase3) * 0.13 * 0.07) * deepMask;
        float dHz = (cos(phase1) * 0.065 * 0.19 + cos(phase2) * 0.095 * 0.14 - sin(phase3) * (-0.11) * 0.07) * deepMask;

        vWaveNormal = normalize(vec3(-dHx * 2.2, 1.0, -dHz * 2.2));
        vWaveHeight = h;
        vWorldPos = wp.xyz;

        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uSunDir;
      uniform vec2 uShoreHalfSize;
      uniform float uCornerRadius;
      uniform vec3 uLagoonColor;
      uniform vec3 uShallowColor;
      uniform vec3 uMidOceanColor;
      uniform vec3 uDeepColor;
      uniform vec3 uSkyReflectColor;
      uniform vec3 uSunGlintColor;
      uniform vec3 uFogColor;

      varying vec3 vWorldPos;
      varying vec3 vWaveNormal;
      varying float vWaveHeight;

      float sdRoundedBox(vec2 p, vec2 b, float r) {
        vec2 q = abs(p) - b + r;
        return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
      }

      void main() {
        vec2 p = vWorldPos.xz;

        float organicCurve =
          sin(p.x * 0.075) * 0.62 +
          cos(p.y * 0.085) * 0.62 +
          sin((p.x + p.y) * 0.045) * 0.42;
        float shoreDist = sdRoundedBox(p, uShoreHalfSize, uCornerRadius) - organicCurve;

        // 4 tầng sắc nước biển nhiệt đới từ ngọc bích bãi cạn tới lam thẫm đại dương
        float lagoonToShallow = smoothstep(-0.4, 5.8, shoreDist);
        float shallowToMid = smoothstep(4.8, 22.0, shoreDist);
        float midToDeep = smoothstep(18.0, 68.0, shoreDist);

        vec3 col = mix(uLagoonColor, uShallowColor, lagoonToShallow);
        col = mix(col, uMidOceanColor, shallowToMid);
        col = mix(col, uDeepColor, midToDeep);

        // Pháp tuyến gợn sóng mịn tầng micro kết hợp sóng lớn 3D
        float r1 = sin(p.x * 0.42 + uTime * 0.95) * cos(p.y * 0.38 - uTime * 0.82);
        float r2 = cos((p.x - p.y) * 0.31 + uTime * 0.74);
        vec3 microN = normalize(vWaveNormal + vec3(r1 * 0.09, 0.0, r2 * 0.09));
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec3 sunD = normalize(uSunDir);

        // 1) Tán xạ ngọc lục bảo xuyên qua đỉnh sóng (Subsurface Scattering)
        float crestSSS = clamp(vWaveHeight * 2.6 + 0.25, 0.0, 1.0) * (1.0 - midToDeep * 0.4);
        col += vec3(0.05, 0.22, 0.20) * crestSSS * 0.55;

        // 2) Phản chiếu bầu trời Schlick Fresnel tự nhiên ở góc nhìn nghiêng ra chân trời
        float fresnel = pow(1.0 - clamp(dot(microN, viewDir), 0.0, 1.0), 4.0);
        col = mix(col, uSkyReflectColor, clamp(fresnel * 0.52, 0.0, 0.48));

        // 3) Dải ánh nắng vàng ấm phản chiếu êm mượt trên mặt sóng (exponent rộng 26 -> 0 chớp hạt!)
        vec3 halfVec = normalize(sunD + viewDir);
        float spec = pow(max(dot(microN, halfVec), 0.0), 26.0);
        col += uSunGlintColor * spec * 0.36 * smoothstep(1.0, 10.0, shoreDist);

        // 4) Vân nắng Caustics lung linh dưới thềm cát nông quanh đảo
        float reefMask = (1.0 - smoothstep(0.5, 15.5, shoreDist)) * smoothstep(-2.0, 0.2, shoreDist);
        float c1 = sin(p.x * 0.64 + uTime * 0.68) * cos(p.y * 0.6 - uTime * 0.56);
        float c2 = sin((p.x - p.y) * 0.48 + uTime * 0.5);
        float c3 = cos((p.x + p.y * 0.7) * 0.72 - uTime * 0.62);
        float reefCaustic = smoothstep(0.22, 0.86, (c1 + c2 + c3 * 0.5) * 0.4 + 0.5);
        col += vec3(0.14, 0.29, 0.26) * reefCaustic * reefMask * 0.48;

        // 5) Hai lớp sóng bạc đầu & bọt trắng vỗ êm vào bờ cát vàng 360°
        float waveCycle1 = fract(uTime * 0.19);
        float waveCycle2 = fract(uTime * 0.19 + 0.5);
        float wavePos1 = mix(6.6, 0.18, waveCycle1);
        float wavePos2 = mix(6.6, 0.18, waveCycle2);
        float waveEnv1 = sin(waveCycle1 * 3.14159265);
        float waveEnv2 = sin(waveCycle2 * 3.14159265);

        float wobble = sin(p.x * 0.21 + uTime * 0.65) * 0.24 + cos(p.y * 0.23 - uTime * 0.6) * 0.24;
        float surf1 = exp(-pow((shoreDist - wavePos1 + wobble) * 1.24, 2.0)) * waveEnv1;
        float surf2 = exp(-pow((shoreDist - wavePos2 - wobble * 0.8) * 1.24, 2.0)) * waveEnv2;

        float swashPos = 0.22 + sin(uTime * 1.05 + p.x * 0.14 + p.y * 0.14) * 0.26;
        float swashFoam = exp(-pow((shoreDist - swashPos) * 1.9, 2.0)) * 0.76;

        float crestFoam = smoothstep(0.24, 0.38, vWaveHeight) * 0.28;
        float totalFoam = clamp((surf1 + surf2) * 0.56 + swashFoam, 0.0, 0.88);
        totalFoam *= smoothstep(-1.4, -0.1, shoreDist) * (1.0 - smoothstep(7.2, 9.8, shoreDist));
        col = mix(col, vec3(0.97, 0.995, 1.0), clamp(totalFoam + crestFoam, 0.0, 0.9));

        float fogFactor = smoothstep(78.0, 178.0, max(shoreDist, 0.0));
        col = mix(col, uFogColor, fogFactor);

        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });
}

/**
 * 3. GLSL NƯỚC HỒ BƠI TRONG VẮT ÊM MẮT + PHẢN CHIẾU FRESNEL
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

        vec3 aquaBase = mix(vec3(0.06, 0.72, 0.9), vec3(0.18, 0.88, 0.95), vUv.y);
        vec3 col = aquaBase + vec3(0.26, 0.48, 0.52) * softCaustic * 0.32;

        float border = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
        float edgeGlow = 1.0 - smoothstep(0.0, 0.045, border);
        col = mix(col, vec3(0.92, 0.99, 1.0), edgeGlow * 0.45);

        gl_FragColor = vec4(col, 0.87);
      }
    `,
  });
}

/**
 * 4. SHADER INJECTION CHO NHÂN VẬT CHIBI & THÚ CƯNG (STYLIZED WRAP-DIFFUSE + FRESNEL RIM-LIGHT):
 * Giữ nguyên 100% đổ bóng PBR chuẩn của `MeshStandardMaterial`, đồng thời bổ sung viền sáng
 * Fresnel ấm áp quanh vai/tóc giúp nhân vật nổi khối tròn trịa kiểu Play Together / Nintendo!
 */
export function enhanceStylizedCharacterMaterial(
  mat: THREE.MeshStandardMaterial,
  rimColorHex: string = "#E0F2FE",
  rimStrength: number = 0.28
): THREE.MeshStandardMaterial {
  const rimColor = new THREE.Color(rimColorHex);
  mat.customProgramCacheKey = () => `stylized-rim-v1-${rimColorHex}-${rimStrength}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uStylizedRimColor = { value: rimColor };
    shader.uniforms.uStylizedRimStrength = { value: rimStrength };

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `
        #include <common>
        uniform vec3 uStylizedRimColor;
        uniform float uStylizedRimStrength;
        `
      )
      .replace(
        "#include <dithering_fragment>",
        /* glsl */ `
        vec3 rimViewDir = normalize(vViewPosition);
        float rimFresnel = pow(1.0 - clamp(dot(normalize(normal), rimViewDir), 0.0, 1.0), 2.75);
        float topBias = clamp(normal.y * 0.5 + 0.65, 0.2, 1.0);
        gl_FragColor.rgb += uStylizedRimColor * rimFresnel * topBias * uStylizedRimStrength;
        #include <dithering_fragment>
        `
      );
  };
  return mat;
}
