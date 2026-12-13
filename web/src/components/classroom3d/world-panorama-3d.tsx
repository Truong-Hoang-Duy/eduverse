"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { getGraphicsPresetConfig } from "@/lib/classroom3d/graphics-preset";
import type { GraphicsQuality, TimeOfDay } from "@/lib/classroom3d/types";

import {
  createGerstnerOceanMaterial,
  createViceAtmosphericSkyMaterial,
} from "./glsl-shaders";
import {
  buildProceduralViceIBL,
  getViceSkyscraperFacadeTextures,
} from "./pbr-textures";

/**
 * Đồng bộ trực tiếp lên `THREE.Scene`:
 * 1) Màu nền bầu trời & Sương mù khí quyển tự nhiên (`FogExp2`)
 * 2) Ánh sáng Phản xạ Môi trường HDRI (`PMREMGenerator` -> `scene.environment`) giúp kính, kim loại, đá bóng, nước phản chiếu trời biển thật 100% (0 byte tải file `.hdr`!).
 */
export function SceneSkyAndFogSync({
  skyTopHex,
  fogHex,
  timeOfDay,
  graphicsQuality,
  isUnderwaterView = false,
}: {
  skyTopHex: string;
  fogHex: string;
  timeOfDay: TimeOfDay;
  graphicsQuality: GraphicsQuality;
  isUnderwaterView?: boolean;
}) {
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  const preset = getGraphicsPresetConfig(graphicsQuality);

  useEffect(() => {
    if (isUnderwaterView) {
      scene.background = new THREE.Color("#073B5C");
      scene.fog = new THREE.Fog("#0A587E", 56, 235);
    } else {
      scene.background = new THREE.Color(skyTopHex);
      scene.fog = new THREE.Fog(fogHex, 205, 520);
    }
  }, [fogHex, isUnderwaterView, scene, skyTopHex]);

  useEffect(() => {
    if (preset.envIntensity <= 0) {
      scene.environment = null;
      return undefined;
    }
    const envTex = buildProceduralViceIBL(gl, timeOfDay);
    scene.environment = envTex;
    const sceneWithIntensity = scene as THREE.Scene & {
      environmentIntensity?: number;
    };
    sceneWithIntensity.environmentIntensity = preset.envIntensity;

    return () => {
      if (scene.environment === envTex) {
        scene.environment = null;
      }
      envTex.dispose();
    };
  }, [gl, preset.envIntensity, scene, timeOfDay]);

  return null;
}

/** Cây Dừa Nhiệt Đới Cong Tự Nhiên (8 tàu lá cong đung đưa theo gió biển + buồng dừa non). */
export function RealisticPalmTree3D({
  position,
  scale = 1,
  leanYaw = 0,
  shadowsEnabled = false,
}: {
  position: [number, number, number];
  scale?: number;
  leanYaw?: number;
  shadowsEnabled?: boolean;
}) {
  const crownRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!crownRef.current) return;
    const t = clock.getElapsedTime();
    crownRef.current.rotation.z = Math.sin(t * 1.35 + position[0] * 0.4) * 0.045;
    crownRef.current.rotation.x = Math.cos(t * 1.1 + position[2] * 0.4) * 0.035;
  });

  const segments = [
    { y: 0.42, z: 0.0, rTop: 0.22, rBot: 0.28, tilt: 0.08 },
    { y: 1.24, z: 0.08, rTop: 0.18, rBot: 0.22, tilt: 0.14 },
    { y: 2.04, z: 0.22, rTop: 0.15, rBot: 0.18, tilt: 0.19 },
    { y: 2.82, z: 0.4, rTop: 0.12, rBot: 0.15, tilt: 0.23 },
    { y: 3.55, z: 0.6, rTop: 0.1, rBot: 0.12, tilt: 0.26 },
  ];

  return (
    <group position={position} rotation={[0, leanYaw, 0]} scale={scale}>
      {segments.map((seg, idx) => (
        <mesh
          key={idx}
          position={[0, seg.y, seg.z]}
          rotation={[seg.tilt, 0, 0]}
          castShadow={shadowsEnabled}
        >
          <cylinderGeometry args={[seg.rTop, seg.rBot, 0.88, 9]} />
          <meshStandardMaterial
            color={idx % 2 === 0 ? "#8B6B52" : "#7A5C45"}
            roughness={0.82}
          />
        </mesh>
      ))}

      {/* Tán lá dừa nhiệt đới cong rủ & chùm dừa */}
      <group ref={crownRef} position={[0, 3.92, 0.72]}>
        {[
          [-0.14, -0.06, 0.1],
          [0.14, -0.06, 0.08],
          [0, -0.08, -0.14],
        ].map(([cx, cy, cz], ci) => (
          <mesh key={ci} position={[cx, cy, cz]}>
            <sphereGeometry args={[0.13, 8, 8]} />
            <meshStandardMaterial color="#5C8A28" roughness={0.42} />
          </mesh>
        ))}

        {Array.from({ length: 8 }, (_, fi) => {
          const yaw = (fi / 8) * Math.PI * 2;
          const droop = fi % 2 === 0 ? 0.28 : 0.42;
          return (
            <group key={fi} rotation={[0, yaw, 0]}>
              <mesh
                position={[0, 0.12, 0.72]}
                rotation={[droop - 0.18, 0, 0]}
                castShadow={shadowsEnabled}
              >
                <boxGeometry args={[0.38, 0.045, 1.45]} />
                <meshStandardMaterial
                  color={fi % 2 === 0 ? "#3E9B47" : "#4CB054"}
                  roughness={0.46}
                />
              </mesh>
              <mesh
                position={[0, -0.14, 1.72]}
                rotation={[droop + 0.34, 0, 0]}
              >
                <boxGeometry args={[0.26, 0.035, 0.92]} />
                <meshStandardMaterial color="#58BD5E" roughness={0.48} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

/** Đường Chân Trời Đô Thị Bờ Biển Vice City & Cầu Dây Văng Vượt Vịnh (1 Draw Call mặt kính/tòa!). */
function ViceCitySkyline3D({
  timeOfDay,
  horizonZ = -76,
}: {
  timeOfDay: TimeOfDay;
  horizonZ?: number;
}) {
  const bridgeCarsRef = useRef<(THREE.Group | null)[]>([]);
  const facade = useMemo(() => getViceSkyscraperFacadeTextures(), []);

  const isNight = timeOfDay === "studio_night";
  const isSunset = timeOfDay === "sunset";
  const windowGlow = isNight ? 1.35 : isSunset ? 0.85 : 0.14;
  const zShift = horizonZ - -76;

  const buildings: {
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    neonHex: string;
    crown?: boolean;
  }[] = [
    { x: -64, z: -74, w: 6.2, h: 19, d: 5.5, neonHex: "#FF5E9E", crown: true },
    { x: -55, z: -78, w: 7.4, h: 27, d: 6.2, neonHex: "#22D3EE", crown: true },
    { x: -45, z: -80, w: 5.8, h: 16, d: 5.2, neonHex: "#FBBF24" },
    { x: 44, z: -79, w: 6.4, h: 22, d: 5.6, neonHex: "#38BDF8", crown: true },
    { x: 54, z: -76, w: 7.8, h: 31, d: 6.4, neonHex: "#FF6B9D", crown: true },
    { x: 65, z: -72, w: 6.0, h: 18, d: 5.4, neonHex: "#2DD4BF" },
    { x: 76, z: -58, w: 6.8, h: 24, d: 5.8, neonHex: "#F59E0B", crown: true },
    { x: -76, z: -56, w: 6.5, h: 21, d: 5.6, neonHex: "#38BDF8" },
  ];

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    bridgeCarsRef.current.forEach((car, idx) => {
      if (!car) return;
      const dir = idx % 2 === 0 ? 1 : -1;
      const span = 58;
      const progress = (((t * (4.5 + idx * 0.7) * dir) % span) + span) % span;
      car.position.x = -29 + progress;
      car.position.z = dir > 0 ? -68.4 : -69.4;
    });
  });

  return (
    <group position={[0, 0, zShift]}>
      {/* Dải bờ kè đại lộ biển Ocean Drive phía chân cao ốc */}
      <mesh position={[-55, -0.75, -76]}>
        <boxGeometry args={[32, 0.9, 11]} />
        <meshStandardMaterial color="#E5D5BE" roughness={0.65} />
      </mesh>
      <mesh position={[58, -0.75, -72]} rotation={[0, -0.25, 0]}>
        <boxGeometry args={[38, 0.9, 11]} />
        <meshStandardMaterial color="#E5D5BE" roughness={0.65} />
      </mesh>

      {/* Cụm Cao ốc Kính & Khách sạn Art-Deco Bờ Biển Vice */}
      {buildings.map((b, idx) => (
        <group key={idx} position={[b.x, -0.5, b.z]}>
          <mesh position={[0, b.h / 2, 0]}>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial
              map={facade.map}
              emissiveMap={facade.emissiveMap}
              emissive="#FFFFFF"
              emissiveIntensity={windowGlow}
              roughnessMap={facade.roughnessMap}
              roughness={0.22}
              metalness={0.68}
            />
          </mesh>
          {/* Viền đèn Neon Penthouse Art-Deco trên đỉnh tòa tháp */}
          <mesh position={[0, b.h + 0.18, 0]}>
            <boxGeometry args={[b.w + 0.3, 0.32, b.d + 0.3]} />
            <meshStandardMaterial
              color={b.neonHex}
              emissive={b.neonHex}
              emissiveIntensity={isNight || isSunset ? 1.8 : 0.65}
            />
          </mesh>
          {b.crown && (
            <mesh position={[0, b.h + 1.4, 0]}>
              <boxGeometry args={[b.w * 0.52, 2.2, b.d * 0.52]} />
              <meshStandardMaterial
                color="#F8FAFC"
                roughness={0.25}
                metalness={0.5}
              />
            </mesh>
          )}
        </group>
      ))}

      {/* 🌉 CẦU DÂY VĂNG VƯỢT VỊNH BIỂN (CAUSEWAY SUSPENSION BRIDGE) */}
      <group position={[0, 0, 0]}>
        {/* Mặt cầu cao tốc vượt biển */}
        <mesh position={[0, 3.2, -68.9]}>
          <boxGeometry args={[64, 0.45, 2.6]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.45} metalness={0.25} />
        </mesh>
        {/* 2 Tháp trụ dây văng chữ H cao vút */}
        {[-16, 16].map((px, pi) => (
          <group key={pi} position={[px, 0, -68.9]}>
            <mesh position={[0, 6.2, -1.1]}>
              <boxGeometry args={[0.85, 14.8, 0.75]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
            </mesh>
            <mesh position={[0, 6.2, 1.1]}>
              <boxGeometry args={[0.85, 14.8, 0.75]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
            </mesh>
            <mesh position={[0, 11.2, 0]}>
              <boxGeometry args={[0.8, 0.65, 2.6]} />
              <meshStandardMaterial
                color="#38BDF8"
                emissive="#38BDF8"
                emissiveIntensity={isNight || isSunset ? 1.3 : 0.35}
              />
            </mesh>
            {/* Dây cáp văng chéo phát sáng nhẹ */}
            {[-1, 1].map((side) =>
              [1, 2, 3].map((ci) => (
                <mesh
                  key={`${side}-${ci}`}
                  position={[side * ci * 3.1, 7.6 - ci * 0.7, 0]}
                  rotation={[0, 0, side * (0.48 + ci * 0.08)]}
                >
                  <cylinderGeometry args={[0.04, 0.04, 8.8 + ci * 1.4, 5]} />
                  <meshBasicMaterial color="#E2E8F0" />
                </mesh>
              ))
            )}
          </group>
        ))}

        {/* Ô tô lướt qua cầu vượt vịnh */}
        {[0, 1, 2, 3].map((ci) => (
          <group
            key={ci}
            ref={(el) => {
              bridgeCarsRef.current[ci] = el;
            }}
            position={[0, 3.62, -68.9]}
          >
            <mesh>
              <boxGeometry args={[1.25, 0.38, 0.58]} />
              <meshStandardMaterial
                color={
                  ci === 0
                    ? "#FB7185"
                    : ci === 1
                      ? "#FACC15"
                      : ci === 2
                        ? "#38BDF8"
                        : "#FFFFFF"
                }
                metalness={0.6}
                roughness={0.2}
              />
            </mesh>
            <mesh position={[ci % 2 === 0 ? 0.68 : -0.68, 0, 0]}>
              <sphereGeometry args={[0.14, 6, 6]} />
              <meshBasicMaterial color="#FEF08A" />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/** Vòm bầu trời 360°: dùng GLSL Atmospheric + Volumetric Clouds trên máy thường/mạnh, fallback nhẹ cho chế độ Tiết kiệm. */
function SkyDome3D({
  skyTopHex,
  horizonHex,
  timeOfDay,
  enableGlsl,
}: {
  skyTopHex: string;
  horizonHex: string;
  timeOfDay: TimeOfDay;
  enableGlsl: boolean;
}) {
  const glslSkyMat = useMemo(
    () => (enableGlsl ? createViceAtmosphericSkyMaterial(timeOfDay) : null),
    [enableGlsl, timeOfDay]
  );

  useEffect(() => () => glslSkyMat?.dispose(), [glslSkyMat]);

  useFrame(({ clock }) => {
    if (glslSkyMat) {
      glslSkyMat.uniforms.uTime.value = clock.getElapsedTime();
    }
  });

  if (glslSkyMat) {
    return (
      <mesh material={glslSkyMat}>
        <sphereGeometry args={[460, 32, 24]} />
      </mesh>
    );
  }

  return (
    <mesh>
      <sphereGeometry args={[440, 20, 16]} />
      <meshBasicMaterial color={horizonHex || skyTopHex} side={THREE.BackSide} fog={false} />
    </mesh>
  );
}

/** Tạo khối bãi cát bo góc tròn 3D có triền dốc mềm mại (bevel) đổ dần xuống làn nước biển ngọc lam */
function createRoundedSandTierGeometry(
  halfW: number,
  halfD: number,
  radius: number,
  depth: number,
  bevelSize: number,
  bevelThickness: number
): THREE.ExtrudeGeometry {
  const r = Math.min(radius, halfW * 0.45, halfD * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-halfW + r, -halfD);
  shape.lineTo(halfW - r, -halfD);
  shape.quadraticCurveTo(halfW, -halfD, halfW, -halfD + r);
  shape.lineTo(halfW, halfD - r);
  shape.quadraticCurveTo(halfW, halfD, halfW - r, halfD);
  shape.lineTo(-halfW + r, halfD);
  shape.quadraticCurveTo(-halfW, halfD, -halfW, halfD - r);
  shape.lineTo(-halfW, -halfD + r);
  shape.quadraticCurveTo(-halfW, -halfD, -halfW + r, -halfD);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize,
    bevelThickness,
    curveSegments: 14,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function OceanSurface3D({
  timeOfDay,
  shoreHalfW,
  shoreHalfD,
  enableGlsl,
  subdivisions = 112,
  isUnderwaterView = false,
  onOceanClick,
}: {
  timeOfDay: TimeOfDay;
  shoreHalfW: number;
  shoreHalfD: number;
  enableGlsl: boolean;
  subdivisions?: number;
  isUnderwaterView?: boolean;
  onOceanClick?: (point: THREE.Vector3) => void;
}) {
  const oceanMat = useMemo(
    () =>
      enableGlsl
        ? createGerstnerOceanMaterial(timeOfDay, shoreHalfW, shoreHalfD)
        : null,
    [enableGlsl, shoreHalfD, shoreHalfW, timeOfDay]
  );

  useEffect(() => () => oceanMat?.dispose(), [oceanMat]);

  useEffect(() => {
    if (!oceanMat) return;
    oceanMat.transparent = isUnderwaterView;
    oceanMat.depthWrite = !isUnderwaterView;
    oceanMat.side = isUnderwaterView ? THREE.DoubleSide : THREE.FrontSide;
    oceanMat.uniforms.uOpacity.value = isUnderwaterView ? 0.22 : 1.0;
    oceanMat.needsUpdate = true;
  }, [isUnderwaterView, oceanMat]);

  useFrame(({ clock }) => {
    if (oceanMat) {
      oceanMat.uniforms.uTime.value = clock.getElapsedTime();
    }
  });

  const outerRadius = Math.max(
    415,
    Math.hypot(shoreHalfW, shoreHalfD) + 275
  );

  if (oceanMat) {
    return (
      <mesh
        position={[0, -1.16, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={oceanMat}
        onClick={
          onOceanClick && !isUnderwaterView
            ? (e) => {
                e.stopPropagation();
                onOceanClick(e.point.clone());
              }
            : undefined
        }
      >
        <planeGeometry
          args={[outerRadius * 2, outerRadius * 2, subdivisions, subdivisions]}
        />
      </mesh>
    );
  }

  return (
    <mesh
      position={[0, -1.18, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      onClick={
        onOceanClick && !isUnderwaterView
          ? (e) => {
              e.stopPropagation();
              onOceanClick(e.point.clone());
            }
          : undefined
      }
    >
      <circleGeometry args={[outerRadius, 40]} />
      <meshStandardMaterial
        color={timeOfDay === "studio_night" ? "#154966" : "#1CA9C9"}
        roughness={0.45}
        transparent={isUnderwaterView}
        opacity={isUnderwaterView ? 0.22 : 1}
        depthWrite={!isUnderwaterView}
        side={isUnderwaterView ? THREE.DoubleSide : THREE.FrontSide}
      />
    </mesh>
  );
}

/** Toàn cảnh Vịnh Biển Nhiệt Đới, Đô Thị Bờ Biển Vice & Quần Đảo Học Viện CodeLuma 360°! */
export function WorldPanorama3D({
  islandWidth,
  islandDepth,
  skyTopHex,
  fogHex,
  timeOfDay,
  graphicsQuality = "ultra",
  isUnderwaterView = false,
  onOceanClick,
}: {
  islandWidth: number;
  islandDepth: number;
  skyTopHex: string;
  fogHex: string;
  timeOfDay: TimeOfDay;
  graphicsQuality?: GraphicsQuality;
  isUnderwaterView?: boolean;
  onOceanClick?: (point: THREE.Vector3) => void;
}) {
  const preset = getGraphicsPresetConfig(graphicsQuality);
  const ferrisWheelRef = useRef<THREE.Group>(null);
  const windmillBladesRef = useRef<THREE.Group>(null);
  const lighthouseBeamRef = useRef<THREE.Group>(null);
  const balloonsRef = useRef<(THREE.Group | null)[]>([]);
  const boatsRef = useRef<(THREE.Group | null)[]>([]);
  const yachtsRef = useRef<(THREE.Group | null)[]>([]);
  const gullsRef = useRef<THREE.Group>(null);

  const halfW = islandWidth / 2;
  const halfD = islandDepth / 2;
  const shoreHalfW = halfW + 6.8;
  const shoreHalfD = halfD + 6.8;
  const bayRadius = Math.hypot(shoreHalfW, shoreHalfD);

  // 3 tầng bãi cát san hô bo tròn ôm khít chu vi đảo, tạo triền cát thoai thoải đổ xuống biển ngọc lam (0 z-fighting!)
  const sandTiersGeo = useMemo(() => {
    const upperDrySand = createRoundedSandTierGeometry(
      halfW + 2.6,
      halfD + 2.6,
      6.2,
      0.16,
      0.95,
      0.1
    );
    const midGoldenSand = createRoundedSandTierGeometry(
      halfW + 4.3,
      halfD + 4.3,
      8.0,
      0.12,
      1.15,
      0.08
    );
    const wetTidalSand = createRoundedSandTierGeometry(
      halfW + 5.8,
      halfD + 5.8,
      9.6,
      0.08,
      1.25,
      0.06
    );
    return { upperDrySand, midGoldenSand, wetTidalSand };
  }, [halfD, halfW]);

  useEffect(
    () => () => {
      sandTiersGeo.upperDrySand.dispose();
      sandTiersGeo.midGoldenSand.dispose();
      sandTiersGeo.wetTidalSand.dispose();
    },
    [sandTiersGeo]
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ferrisWheelRef.current) {
      ferrisWheelRef.current.rotation.z = t * 0.22;
    }
    if (windmillBladesRef.current) {
      windmillBladesRef.current.rotation.z = -t * 0.95;
    }
    if (lighthouseBeamRef.current) {
      lighthouseBeamRef.current.rotation.y = t * 0.65;
    }
    if (gullsRef.current) {
      gullsRef.current.rotation.y = t * 0.14;
      gullsRef.current.position.y = 14.5 + Math.sin(t * 0.8) * 1.1;
    }
    balloonsRef.current.forEach((b, idx) => {
      if (!b) return;
      b.position.y = 16 + idx * 3.5 + Math.sin(t * 0.7 + idx * 1.8) * 1.4;
    });
    // Quỹ đạo elip rộng rãi vượt qua cả 4 mũi đảo và 3 bến cảng (0 va vào bờ cát!)
    boatsRef.current.forEach((boat, idx) => {
      if (!boat) return;
      const dir = idx === 0 ? 1 : -1;
      const angle = t * 0.055 * dir + idx * Math.PI;
      const rx = shoreHalfW * 1.42 + 16 + idx * 9;
      const rz = shoreHalfD * 1.42 + 16 + idx * 8;
      boat.position.set(
        Math.cos(angle) * rx,
        -1.08,
        Math.sin(angle) * rz
      );
      boat.rotation.y = -angle + (dir > 0 ? 0 : Math.PI);
    });
    yachtsRef.current.forEach((yacht, idx) => {
      if (!yacht) return;
      const angle = -t * 0.085 + idx * 2.8 + 0.9;
      const rx = shoreHalfW * 1.46 + 26 + idx * 10;
      const rz = shoreHalfD * 1.46 + 24 + idx * 8;
      yacht.position.set(
        Math.cos(angle) * rx,
        -1.06,
        Math.sin(angle) * rz
      );
      yacht.rotation.y = -angle + Math.PI;
    });
  });

  const isNight = timeOfDay === "studio_night";
  const isSunset = timeOfDay === "sunset";
  const grassColor = isNight ? "#336B58" : "#6BCB77";
  const isMegaCity = islandWidth > 100;
  // Tự đẩy thuyền, quần đảo xa & cao ốc ra ngoài khơi tương ứng với kích thước Thành phố!
  const bayScale = Math.max(1, (bayRadius + 14) / 28);

  const distantIslands: {
    pos: [number, number, number];
    r: number;
    hillH: number;
    snow?: boolean;
  }[] = [
    { pos: [-60 * bayScale, -1.15, -48 * bayScale], r: 16, hillH: 9.5, snow: true },
    { pos: [62 * bayScale, -1.15, -46 * bayScale], r: 15, hillH: 8.0 },
    { pos: [-64 * bayScale, -1.15, 22 * bayScale], r: 14, hillH: 7.0 },
    { pos: [64 * bayScale, -1.15, 24 * bayScale], r: 14, hillH: 7.2 },
    { pos: [-50 * bayScale, -1.15, 56 * bayScale], r: 15, hillH: 7.6 },
    { pos: [54 * bayScale, -1.15, 56 * bayScale], r: 16, hillH: 8.4 },
  ];

  const balloons: { pos: [number, number, number]; color: string }[] = [
    { pos: [-32 * bayScale, 18, -28 * bayScale], color: "#FB7185" },
    { pos: [34 * bayScale, 21, -24 * bayScale], color: "#FBBF24" },
    { pos: [-38 * bayScale, 19, 22 * bayScale], color: "#38BDF8" },
  ];

  // Rặng dừa cong nhiệt đới cho các đảo Diorama nhỏ (Thành phố lớn dùng tổ hợp bờ biển CityCoastline3D riêng)
  const beachPalms: [number, number, number, number][] = isMegaCity
    ? []
    : [
        [-(halfW + 2.2), -0.82, -(halfD + 1.4), 0.7],
        [halfW + 2.2, -0.82, -(halfD + 1.4), -0.8],
        [-(halfW + 2.2), -0.82, halfD + 1.4, 2.2],
        [halfW + 2.2, -0.82, halfD + 1.4, -2.1],
      ];

  return (
    <group>
      <SceneSkyAndFogSync
        skyTopHex={skyTopHex}
        fogHex={fogHex}
        timeOfDay={timeOfDay}
        graphicsQuality={graphicsQuality}
        isUnderwaterView={isUnderwaterView}
      />

      <SkyDome3D
        skyTopHex={skyTopHex}
        horizonHex={fogHex}
        timeOfDay={timeOfDay}
        enableGlsl={preset.enableGlslSkyAndOcean}
      />

      <OceanSurface3D
        timeOfDay={timeOfDay}
        shoreHalfW={shoreHalfW}
        shoreHalfD={shoreHalfD}
        enableGlsl={preset.enableGlslSkyAndOcean}
        subdivisions={preset.oceanSubdivisions}
        isUnderwaterView={isUnderwaterView}
        onOceanClick={onOceanClick}
      />

      {preset.enableViceCoastline && (
        <ViceCitySkyline3D
          timeOfDay={timeOfDay}
          horizonZ={-Math.max(82, shoreHalfD + 72)}
        />
      )}

      {/* 3 tầng Bãi Cát Vàng Coral Sand thoai thoải ôm khít chu vi đảo chính (Click-to-Walk/Swim từ dưới biển lên bờ tự ngoi lên chuẩn xác!) */}
      <mesh
        position={[0, -1.25, 0]}
        geometry={sandTiersGeo.wetTidalSand}
        receiveShadow={preset.shadows}
        onClick={
          onOceanClick
            ? (e) => {
                e.stopPropagation();
                onOceanClick(e.point.clone());
              }
            : undefined
        }
      >
        <meshStandardMaterial
          color={isNight ? "#8D7B5E" : "#DFBE84"}
          roughness={0.46}
        />
      </mesh>
      <mesh
        position={[0, -1.16, 0]}
        geometry={sandTiersGeo.midGoldenSand}
        receiveShadow={preset.shadows}
        onClick={
          onOceanClick
            ? (e) => {
                e.stopPropagation();
                onOceanClick(e.point.clone());
              }
            : undefined
        }
      >
        <meshStandardMaterial
          color={isNight ? "#9E8B6B" : "#F2D399"}
          roughness={0.72}
        />
      </mesh>
      <mesh
        position={[0, -1.04, 0]}
        geometry={sandTiersGeo.upperDrySand}
        receiveShadow={preset.shadows}
        onClick={
          onOceanClick
            ? (e) => {
                e.stopPropagation();
                onOceanClick(e.point.clone());
              }
            : undefined
        }
      >
        <meshStandardMaterial
          color={isNight ? "#B29F7E" : "#FAF0CA"}
          roughness={0.8}
        />
      </mesh>

      {/* Rặng dừa cong nhiệt đới bên bờ cát đảo Học viện nhỏ */}
      {preset.enableViceCoastline &&
        beachPalms.map(([px, py, pz, yaw], idx) => (
          <RealisticPalmTree3D
            key={idx}
            position={[px, py, pz]}
            leanYaw={yaw}
            scale={0.92}
          />
        ))}

      {/* Quần đảo đồi cỏ xanh, núi tuyết & rặng dừa bao quanh 360° */}
      {distantIslands.map((isl, idx) => (
        <group key={idx} position={isl.pos}>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[isl.r, isl.r + 2.0, 0.42, 22]} />
            <meshStandardMaterial color="#F3D9A4" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.48, 0]}>
            <cylinderGeometry args={[isl.r - 1.3, isl.r, 0.55, 22]} />
            <meshStandardMaterial color={grassColor} roughness={0.78} />
          </mesh>
          <mesh position={[0, isl.hillH / 2 + 0.5, 0]}>
            <coneGeometry args={[isl.r * 0.68, isl.hillH, 12]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? "#43935D" : "#54AA70"}
              roughness={0.78}
            />
          </mesh>
          {isl.snow && (
            <mesh position={[0, isl.hillH * 0.82 + 0.5, 0]}>
              <coneGeometry args={[isl.r * 0.26, isl.hillH * 0.36, 12]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.5} />
            </mesh>
          )}
          {[-0.5, 0.45, 0.15].map((ang, ti) => (
            <group
              key={ti}
              position={[
                Math.cos(ang * 4 + idx) * (isl.r * 0.68),
                0.75,
                Math.sin(ang * 4 + idx) * (isl.r * 0.68),
              ]}
            >
              <mesh position={[0, 0.6, 0]}>
                <cylinderGeometry args={[0.16, 0.24, 1.2, 6]} />
                <meshStandardMaterial color="#7C5438" />
              </mesh>
              <mesh position={[0, 1.9, 0]}>
                <dodecahedronGeometry args={[1.25, 1]} />
                <meshStandardMaterial
                  color={(idx + ti) % 3 === 0 ? "#F9A8D4" : "#48B07E"}
                  roughness={0.68}
                />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* 🎡 VÒNG ĐU QUAY KHỔNG LỒ NEON (FERRIS WHEEL) Ở BỜ BIỂN */}
      <group position={[-41 * bayScale, 0.2, -33 * bayScale]} rotation={[0, 0.55, 0]}>
        <mesh position={[-1.4, 4.5, 0]} rotation={[0, 0, -0.18]}>
          <cylinderGeometry args={[0.22, 0.3, 9.4, 8]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh position={[1.4, 4.5, 0]} rotation={[0, 0, 0.18]}>
          <cylinderGeometry args={[0.22, 0.3, 9.4, 8]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.5} roughness={0.3} />
        </mesh>
        <group ref={ferrisWheelRef} position={[0, 8.8, 0.4]}>
          <mesh>
            <torusGeometry args={[6.2, 0.22, 12, 32]} />
            <meshStandardMaterial
              color="#FF6B9D"
              emissive="#FF5E9E"
              emissiveIntensity={isNight || isSunset ? 1.4 : 0.55}
            />
          </mesh>
          {Array.from({ length: 8 }, (_, ci) => {
            const a = (ci / 8) * Math.PI * 2;
            const cabColors = ["#FB7185", "#38BDF8", "#34D399", "#FACC15"];
            return (
              <mesh
                key={ci}
                position={[Math.cos(a) * 6.2, Math.sin(a) * 6.2, 0]}
              >
                <boxGeometry args={[1.1, 1.1, 1.1]} />
                <meshStandardMaterial
                  color={cabColors[ci % 4]}
                  roughness={0.25}
                  metalness={0.35}
                />
              </mesh>
            );
          })}
        </group>
      </group>

      {/* 🌬️ CỐI XAY GIÓ XOAY CÁNH Ở ĐỒI PHÍA ĐÔNG */}
      <group position={[43 * bayScale, 0.1, -31 * bayScale]} rotation={[0, -0.5, 0]}>
        <mesh position={[0, 4.2, 0]}>
          <cylinderGeometry args={[1.1, 1.85, 8.4, 12]} />
          <meshStandardMaterial color="#FAF7F0" roughness={0.55} />
        </mesh>
        <mesh position={[0, 9.1, 0]}>
          <coneGeometry args={[1.35, 1.8, 12]} />
          <meshStandardMaterial color="#E07A5F" roughness={0.45} />
        </mesh>
        <group ref={windmillBladesRef} position={[0, 7.6, 1.25]}>
          {[0, 1, 2, 3].map((bi) => (
            <mesh
              key={bi}
              rotation={[0, 0, (bi * Math.PI) / 2]}
              position={[
                Math.cos((bi * Math.PI) / 2) * 2.4,
                Math.sin((bi * Math.PI) / 2) * 2.4,
                0,
              ]}
            >
              <boxGeometry args={[4.4, 0.58, 0.08]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
            </mesh>
          ))}
        </group>
      </group>

      {/* 🗼 NGỌN HẢI ĐĂNG ĐỎ TRẮNG */}
      <group position={[47 * bayScale, 0.1, 16 * bayScale]}>
        <mesh position={[0, 4.5, 0]}>
          <cylinderGeometry args={[0.9, 1.45, 9.0, 14]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.45} />
        </mesh>
        {[2.0, 5.0, 7.6].map((hy) => (
          <mesh key={hy} position={[0, hy, 0]}>
            <cylinderGeometry args={[1.18, 1.26, 1.2, 14]} />
            <meshStandardMaterial color="#EF4444" roughness={0.45} />
          </mesh>
        ))}
        <mesh position={[0, 9.5, 0]}>
          <cylinderGeometry args={[0.85, 0.85, 1.1, 14]} />
          <meshStandardMaterial
            color="#FEF08A"
            emissive="#FACC15"
            emissiveIntensity={1.6}
          />
        </mesh>
        <mesh position={[0, 10.6, 0]}>
          <coneGeometry args={[1.1, 1.2, 14]} />
          <meshStandardMaterial color="#DC2626" roughness={0.4} />
        </mesh>
      </group>

      {/* 🎈 3 KHINH KHÍ CẦU BAY TRÊN TRỜI */}
      {balloons.map((b, idx) => (
        <group
          key={idx}
          ref={(el) => {
            balloonsRef.current[idx] = el;
          }}
          position={b.pos}
        >
          <mesh>
            <sphereGeometry args={[2.1, 16, 16]} />
            <meshStandardMaterial color={b.color} roughness={0.35} metalness={0.1} />
          </mesh>
          <mesh position={[0, -2.5, 0]}>
            <boxGeometry args={[0.75, 0.65, 0.75]} />
            <meshStandardMaterial color="#A47148" />
          </mesh>
        </group>
      ))}

      {/* ⛵ 2 THUYỀN BUỒM + 🛥️ 2 DU THUYỀN CAO TỐC RẼ SÓNG TRẮNG KIỂU VICE MARINA */}
      {[0, 1].map((idx) => (
        <group
          key={`sail-${idx}`}
          ref={(el) => {
            boatsRef.current[idx] = el;
          }}
        >
          <mesh position={[0, 0.2, 0]}>
            <boxGeometry args={[1.2, 0.45, 2.8]} />
            <meshStandardMaterial color="#FAF7F0" roughness={0.25} />
          </mesh>
          <mesh position={[0, 1.6, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 2.6, 6]} />
            <meshStandardMaterial color="#7C5438" />
          </mesh>
          <mesh position={[0, 1.7, 0.35]} rotation={[0, Math.PI / 2, 0]}>
            <coneGeometry args={[0.95, 2.1, 3]} />
            <meshStandardMaterial color={idx === 0 ? "#FFFFFF" : "#FDE68A"} />
          </mesh>
        </group>
      ))}

      {preset.enableViceCoastline &&
        [0, 1].map((idx) => (
          <group
            key={`yacht-${idx}`}
            ref={(el) => {
              yachtsRef.current[idx] = el;
            }}
          >
            {/* Thân du thuyền trắng bóng + Kính đen buồng lái */}
            <mesh position={[0, 0.24, 0]}>
              <boxGeometry args={[1.55, 0.55, 4.2]} />
              <meshStandardMaterial
                color="#FFFFFF"
                roughness={0.15}
                metalness={0.35}
              />
            </mesh>
            <mesh position={[0, 0.68, -0.25]}>
              <boxGeometry args={[1.22, 0.42, 1.85]} />
              <meshStandardMaterial
                color="#0F172A"
                roughness={0.1}
                metalness={0.85}
              />
            </mesh>
            {/* Vệt bọt sóng chữ V trắng xóa phía đuôi cano cao tốc */}
            <mesh position={[-0.65, -0.02, -3.2]} rotation={[-Math.PI / 2, 0, -0.22]}>
              <planeGeometry args={[0.42, 3.6]} />
              <meshBasicMaterial
                color="#FFFFFF"
                transparent
                opacity={0.62}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0.65, -0.02, -3.2]} rotation={[-Math.PI / 2, 0, 0.22]}>
              <planeGeometry args={[0.42, 3.6]} />
              <meshBasicMaterial
                color="#FFFFFF"
                transparent
                opacity={0.62}
                depthWrite={false}
              />
            </mesh>
          </group>
        ))}

      {/* 🕊️ ĐÀN CHIM HẢI ÂU BAY LƯỢN TRÊN VỊNH BIỂN */}
      {preset.enableViceCoastline && (
        <group ref={gullsRef} position={[0, 14.5, 0]}>
          {[0, 1, 2, 3, 4].map((gi) => (
            <group
              key={gi}
              position={[24 + gi * 1.6, (gi % 2) * 0.7, -14 + gi * 1.4]}
            >
              <mesh position={[-0.28, 0, 0]} rotation={[0, 0, 0.28]}>
                <boxGeometry args={[0.58, 0.04, 0.18]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
              <mesh position={[0.28, 0, 0]} rotation={[0, 0, -0.28]}>
                <boxGeometry args={[0.58, 0.04, 0.18]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}
