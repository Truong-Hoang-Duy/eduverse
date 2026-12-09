"use client";

import { useFrame } from "@react-three/fiber";
import { memo, type MutableRefObject, useMemo, useRef } from "react";
import * as THREE from "three";

import {
  CITY_FISHING_PIERS,
  SECRET_OFFSHORE_ISLANDS,
  type SecretOffshoreIslandDef,
} from "@/lib/classroom3d/world-life-upgrades";
import type { WeatherKind } from "@/lib/classroom3d/types";

import { SpritePillLabel } from "./sprite-label-3d";
import { RealisticPalmTree3D } from "./world-panorama-3d";

const PARTICLE_COUNT = 200;

/**
 * 1. Hệ Thời Tiết Động 60–144 FPS bằng 1 `THREE.InstancedMesh` duy nhất (1 Draw Call, 0 React re-render):
 * - 🌸 Mưa Cánh Hoa Anh Đào (`sakura_breeze`)
 * - 🌧️ Mưa Rào Lo-Fi (`lofi_rain`)
 * - 🌈 Cầu Vồng Đôi Bắc Ngang Vịnh Biển (`double_rainbow`)
 * - 🌠 Mưa Sao Băng Đêm Ước Nguyện (`meteor_shower`)
 */
function DynamicWeatherEffects3D({
  weather,
  selfPosRef,
}: {
  weather: WeatherKind;
  selfPosRef?: MutableRefObject<{ x: number; z: number }>;
}) {
  const instancedRef = useRef<THREE.InstancedMesh>(null);
  const meteorRefs = useRef<(THREE.Group | null)[]>([]);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const seeds = useMemo(() => {
    return Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
      ox: ((i * 73) % 76) - 38,
      oy: (i * 19) % 22,
      oz: ((i * 47) % 76) - 38,
      phase: i * 0.43,
      speed: 0.85 + (i % 7) * 0.12,
    }));
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const cx = selfPosRef?.current?.x ?? 0;
    const cz = selfPosRef?.current?.z ?? 0;

    if (
      instancedRef.current &&
      (weather === "sakura_breeze" || weather === "lofi_rain")
    ) {
      const isRain = weather === "lofi_rain";
      for (let i = 0; i < PARTICLE_COUNT; i += 1) {
        const s = seeds[i];
        const fallSpeed = isRain ? 19.5 * s.speed : 2.4 * s.speed;
        const y = 22 - ((s.oy + t * fallSpeed) % 22);
        const driftX = isRain
          ? Math.sin(s.phase) * 0.6
          : Math.sin(t * 1.4 + s.phase) * 3.2;
        const driftZ = isRain
          ? 0
          : Math.cos(t * 1.1 + s.phase) * 2.6;

        dummy.position.set(cx + s.ox + driftX, y, cz + s.oz + driftZ);
        if (isRain) {
          dummy.rotation.set(0.12, 0, 0);
          dummy.scale.set(0.035, 0.95, 0.035);
        } else {
          dummy.rotation.set(t * 2.1 + s.phase, t * 1.5, s.phase);
          dummy.scale.set(0.18, 0.04, 0.13);
        }
        dummy.updateMatrix();
        instancedRef.current.setMatrixAt(i, dummy.matrix);
      }
      instancedRef.current.instanceMatrix.needsUpdate = true;
    }

    if (weather === "meteor_shower") {
      meteorRefs.current.forEach((m, idx) => {
        if (!m) return;
        const cycle = (t * 0.55 + idx * 0.27) % 1;
        const mx = -95 + cycle * 195 + (idx - 1.5) * 26;
        const my = 76 - cycle * 44 + idx * 4;
        const mz = -92 + (idx % 2 === 0 ? -12 : 14);
        m.position.set(mx, my, mz);
        m.visible = cycle < 0.82;
      });
    }
  });

  if (weather === "clear") return null;

  const rainbowColors = [
    "#EF4444",
    "#F97316",
    "#FACC15",
    "#22C55E",
    "#38BDF8",
    "#818CF8",
  ];

  return (
    <group>
      {(weather === "sakura_breeze" || weather === "lofi_rain") && (
        <instancedMesh
          ref={instancedRef}
          args={[undefined, undefined, PARTICLE_COUNT]}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial
            color={weather === "lofi_rain" ? "#BAE6FD" : "#F9A8D4"}
            transparent
            opacity={weather === "lofi_rain" ? 0.55 : 0.88}
          />
        </instancedMesh>
      )}

      {/* 🌈 Cầu Vồng Đôi Rực Rỡ Bắc Ngang Vịnh Biển */}
      {weather === "double_rainbow" && (
        <group position={[0, -4, -96]}>
          {rainbowColors.map((col, idx) => (
            <mesh key={`rb1-${idx}`}>
              <torusGeometry
                args={[96 - idx * 1.55, 0.72, 10, 64, Math.PI]}
              />
              <meshBasicMaterial
                color={col}
                transparent
                opacity={0.42}
                depthWrite={false}
              />
            </mesh>
          ))}
          {rainbowColors.map((col, idx) => (
            <mesh key={`rb2-${idx}`}>
              <torusGeometry
                args={[112 - idx * 1.4, 0.52, 8, 64, Math.PI]}
              />
              <meshBasicMaterial
                color={col}
                transparent
                opacity={0.22}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* 🌠 4 Vệt Sao Băng Vụt Qua Bầu Trời Đêm */}
      {weather === "meteor_shower" &&
        [0, 1, 2, 3].map((idx) => (
          <group
            key={`meteor-${idx}`}
            ref={(el) => {
              meteorRefs.current[idx] = el;
            }}
            rotation={[0, 0, -0.45]}
          >
            <mesh>
              <sphereGeometry args={[0.55, 10, 10]} />
              <meshBasicMaterial color="#FEF08A" />
            </mesh>
            <mesh position={[-4.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <coneGeometry args={[0.42, 9.0, 8]} />
              <meshBasicMaterial
                color="#38BDF8"
                transparent
                opacity={0.68}
              />
            </mesh>
          </group>
        ))}
    </group>
  );
}

/** 2. Ba Điểm Câu Cá Chill tại 3 Cầu Cảng Biển (có cần câu & phao đỏ-trắng nhấp nhô)! */
function HarborFishingPiers3D({
  onOpenFishing,
}: {
  onOpenFishing?: () => void;
}) {
  const floatRefs = useRef<(THREE.Group | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    floatRefs.current.forEach((f, idx) => {
      if (!f) return;
      f.position.y = -1.08 + Math.sin(t * 2.6 + idx * 1.3) * 0.08;
    });
  });

  return (
    <group>
      {CITY_FISHING_PIERS.map((pier, idx) => (
        <group key={pier.id}>
          {/* Giá cắm cần câu & xô đựng cá trên mặt cầu cảng */}
          <group
            position={[pier.x, 0, pier.z]}
            onClick={(e) => {
              e.stopPropagation();
              onOpenFishing?.();
            }}
          >
            <mesh position={[0, 0.25, 0]}>
              <cylinderGeometry args={[0.24, 0.2, 0.5, 12]} />
              <meshStandardMaterial color="#0EA5E9" roughness={0.4} />
            </mesh>
            <mesh position={[0.25, 0.95, 0.2]} rotation={[0.55, 0, -0.15]}>
              <cylinderGeometry args={[0.025, 0.045, 2.2, 8]} />
              <meshStandardMaterial color="#92400E" roughness={0.6} />
            </mesh>
            <SpritePillLabel
              position={[0, 2.1, 0]}
              text="🎣 Điểm Câu Cá Biển"
              subtext="[E] Quăng cần câu!"
              borderHex="#38BDF8"
              scaleX={2.5}
              scaleY={0.72}
            />
          </group>

          {/* Phao câu cá Đỏ-Trắng nhấp nhô trên mặt biển */}
          <group
            ref={(el) => {
              floatRefs.current[idx] = el;
            }}
            position={[pier.waterX, -1.08, pier.waterZ]}
          >
            <mesh position={[0, 0.08, 0]}>
              <sphereGeometry args={[0.16, 10, 10]} />
              <meshStandardMaterial color="#EF4444" />
            </mesh>
            <mesh position={[0, -0.04, 0]}>
              <sphereGeometry args={[0.15, 10, 10]} />
              <meshStandardMaterial color="#FFFFFF" />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

/** 3. Ba Hòn Đảo Kho Báu Bí Mật Ngoài Đại Dương 360° (Đảo Rùa Vàng, Đảo San Hô Neon, Đảo Hải Tặc Binary)! */
function SecretOffshoreIslands3D({
  claimedIslandIds,
  onClaimIsland,
}: {
  claimedIslandIds: string[];
  onClaimIsland?: (island: SecretOffshoreIslandDef) => void;
}) {
  const chestRefs = useRef<(THREE.Group | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    chestRefs.current.forEach((c, idx) => {
      if (!c) return;
      c.position.y = 0.82 + Math.sin(t * 2.4 + idx) * 0.14;
      c.rotation.y = t * 0.9 + idx;
    });
  });

  return (
    <group>
      {SECRET_OFFSHORE_ISLANDS.map((isl, idx) => {
        const claimed = claimedIslandIds.includes(isl.id);
        return (
          <group
            key={isl.id}
            position={[isl.x, -1.02, isl.z]}
            onClick={(e) => {
              e.stopPropagation();
              onClaimIsland?.(isl);
            }}
          >
            {/* Đế bãi cát vàng san hô nổi trên mặt biển */}
            <mesh position={[0, 0.22, 0]}>
              <cylinderGeometry
                args={[isl.radius * 0.78, isl.radius, 0.65, 24]}
              />
              <meshStandardMaterial color="#F3D59B" roughness={0.82} />
            </mesh>
            <mesh position={[0, 0.56, 0]}>
              <cylinderGeometry
                args={[isl.radius * 0.55, isl.radius * 0.74, 0.28, 22]}
              />
              <meshStandardMaterial color="#4ADE80" roughness={0.75} />
            </mesh>

            {/* Rặng dừa nhiệt đới trên đảo xa */}
            <RealisticPalmTree3D
              position={[-3.6, 0.65, -2.4]}
              scale={0.95}
              leanYaw={0.6}
            />
            <RealisticPalmTree3D
              position={[3.8, 0.65, 2.2]}
              scale={0.88}
              leanYaw={-0.8}
            />

            {/* Kiến trúc biểu tượng riêng của từng đảo */}
            {isl.theme === "golden_turtle" && (
              <group position={[0, 1.05, -2.2]}>
                {/* Tượng Thần Kim Quy Vàng */}
                <mesh>
                  <sphereGeometry
                    args={[1.65, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]}
                  />
                  <meshStandardMaterial
                    color="#FACC15"
                    emissive="#D97706"
                    emissiveIntensity={0.35}
                    metalness={0.65}
                    roughness={0.22}
                  />
                </mesh>
                <mesh position={[0, 0.35, 1.75]}>
                  <sphereGeometry args={[0.52, 12, 12]} />
                  <meshStandardMaterial
                    color="#FDE047"
                    metalness={0.6}
                    roughness={0.25}
                  />
                </mesh>
              </group>
            )}

            {isl.theme === "neon_coral" && (
              <group position={[0, 0.7, -1.8]}>
                {[
                  [-1.6, 1.4, "#22D3EE"],
                  [0, 2.2, "#EC4899"],
                  [1.6, 1.5, "#A855F7"],
                ].map(([cx, h, col], ci) => (
                  <mesh
                    key={ci}
                    position={[Number(cx), Number(h) * 0.5, 0]}
                    rotation={[0, 0, (ci - 1) * 0.22]}
                  >
                    <coneGeometry args={[0.55, Number(h), 6]} />
                    <meshStandardMaterial
                      color={String(col)}
                      emissive={String(col)}
                      emissiveIntensity={1.1}
                    />
                  </mesh>
                ))}
              </group>
            )}

            {isl.theme === "binary_pirate" && (
              <group position={[-1.4, 0.7, -2.0]} rotation={[0, 0.3, 0.18]}>
                {/* Cột buồm tàu hải tặc cổ & cờ Binary 01 */}
                <mesh position={[0, 2.2, 0]}>
                  <cylinderGeometry args={[0.14, 0.2, 4.4, 10]} />
                  <meshStandardMaterial color="#78350F" roughness={0.8} />
                </mesh>
                <mesh position={[0.85, 3.6, 0]}>
                  <boxGeometry args={[1.6, 0.95, 0.08]} />
                  <meshStandardMaterial color="#0F172A" />
                </mesh>
              </group>
            )}

            {/* Rương Kho Báu Phát Sáng ở trung tâm đảo */}
            <group
              ref={(el) => {
                chestRefs.current[idx] = el;
              }}
              position={[0, 1.15, 2.2]}
            >
              <mesh>
                <boxGeometry args={[1.15, 0.78, 0.82]} />
                <meshStandardMaterial
                  color={claimed ? "#64748B" : "#B45309"}
                  metalness={0.4}
                  roughness={0.35}
                />
              </mesh>
              <mesh position={[0, 0.12, 0]}>
                <boxGeometry args={[1.2, 0.16, 0.86]} />
                <meshStandardMaterial
                  color="#FACC15"
                  emissive="#F59E0B"
                  emissiveIntensity={claimed ? 0.2 : 1.2}
                  metalness={0.75}
                  roughness={0.2}
                />
              </mesh>
            </group>

            <SpritePillLabel
              position={[0, 4.2, 0]}
              text={`${isl.emoji} ${isl.name}`}
              subtext={
                claimed
                  ? "✓ Đã mở Kho báu Đảo!"
                  : `[E] Mở Kho Báu (+${isl.rewardCoins} Xu)`
              }
              borderHex={isl.accentHex}
              scaleX={3.4}
              scaleY={0.86}
            />
          </group>
        );
      })}
    </group>
  );
}

export const CityWorldLife3D = memo(function CityWorldLife3D({
  weather,
  selfPosRef,
  claimedIslandIds,
  onOpenFishing,
  onClaimIsland,
}: {
  weather: WeatherKind;
  selfPosRef?: MutableRefObject<{ x: number; z: number }>;
  claimedIslandIds: string[];
  onOpenFishing?: () => void;
  onClaimIsland?: (island: SecretOffshoreIslandDef) => void;
}) {
  return (
    <group>
      <DynamicWeatherEffects3D weather={weather} selfPosRef={selfPosRef} />
      <HarborFishingPiers3D onOpenFishing={onOpenFishing} />
      <SecretOffshoreIslands3D
        claimedIslandIds={claimedIslandIds}
        onClaimIsland={onClaimIsland}
      />
    </group>
  );
});
