"use client";

import { useFrame } from "@react-three/fiber";
import { memo, useRef } from "react";
import * as THREE from "three";

import {
  GRAND_PRIX_TRACKS,
  type GrandPrixRaceState,
  type GrandPrixTrackId,
} from "@/lib/classroom3d/city-multiplayer-plus";

import { SpritePillLabel } from "./sprite-label-3d";

/** Cổng Xuất phát 3D (Đèn tín hiệu Đỏ-Vàng-Xanh F1) & các Vòm Checkpoint Hologram + Hộp ? Code Boost! */
export const CityGrandPrix3D = memo(function CityGrandPrix3D({
  activeRace,
  selfNextCheckpointIndex,
  onInteractGate,
}: {
  activeRace: GrandPrixRaceState | null;
  selfNextCheckpointIndex: number | null;
  onInteractGate?: (trackId: GrandPrixTrackId) => void;
}) {
  const boostCubeRefs = useRef<(THREE.Mesh | null)[]>([]);
  const ringRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    boostCubeRefs.current.forEach((cube, idx) => {
      if (!cube) return;
      cube.rotation.y = t * 2.1 + idx * 0.8;
      cube.rotation.x = Math.sin(t * 1.6 + idx) * 0.35;
      cube.position.y = 1.65 + Math.sin(t * 2.8 + idx) * 0.24;
    });
    ringRefs.current.forEach((ring, idx) => {
      if (!ring) return;
      const s = 0.94 + Math.sin(t * 3.4 + idx) * 0.08;
      ring.scale.set(s, s, 1);
    });
  });

  const tracks = Object.values(GRAND_PRIX_TRACKS);
  const activeTrack = activeRace ? GRAND_PRIX_TRACKS[activeRace.trackId] : null;

  return (
    <group>
      {/* 2 Cổng Xuất Phát luôn hiện tại Trường đua F1 & Bến Du thuyền Sunset Marina */}
      {tracks.map((track) => {
        const isCurrentRaceTrack = activeRace?.trackId === track.id;
        const baseY = track.domain === "sea" ? -1.05 : 0;
        const lightColor =
          isCurrentRaceTrack && activeRace?.status === "racing"
            ? "#22C55E"
            : isCurrentRaceTrack && activeRace?.status === "countdown"
              ? "#FACC15"
              : "#EF4444";

        return (
          <group
            key={track.id}
            position={[track.startGate.x, baseY, track.startGate.z]}
            rotation={[0, track.startGate.yaw, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onInteractGate?.(track.id);
            }}
          >
            {/* 2 Trụ cổng đua */}
            {[-4.2, 4.2].map((px) => (
              <mesh key={px} position={[px, 2.5, 0]}>
                <cylinderGeometry args={[0.24, 0.3, 5.0, 12]} />
                <meshStandardMaterial
                  color="#0F172A"
                  metalness={0.65}
                  roughness={0.25}
                />
              </mesh>
            ))}

            {/* Xà ngang LED Grand Prix + 3 Đèn Tín Hiệu F1 */}
            <mesh position={[0, 4.85, 0]}>
              <boxGeometry args={[9.2, 0.72, 0.55]} />
              <meshStandardMaterial
                color="#0F172A"
                emissive={track.accentHex}
                emissiveIntensity={0.28}
                metalness={0.5}
                roughness={0.25}
              />
            </mesh>
            {[-1.5, 0, 1.5].map((lx, li) => (
              <mesh key={li} position={[lx, 4.85, 0.32]}>
                <sphereGeometry args={[0.22, 12, 12]} />
                <meshStandardMaterial
                  color={lightColor}
                  emissive={lightColor}
                  emissiveIntensity={1.6}
                />
              </mesh>
            ))}

            {/* Vạch kẻ Caro Đen-Trắng dưới mặt đường/mặt biển */}
            <mesh
              position={[0, track.domain === "sea" ? 0.12 : 0.035, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[8.0, 1.4]} />
              <meshStandardMaterial
                color="#F8FAFC"
                emissive={track.accentHex}
                emissiveIntensity={0.22}
                polygonOffset
                polygonOffsetFactor={-2}
              />
            </mesh>

            <SpritePillLabel
              position={[0, 6.05, 0]}
              text={
                isCurrentRaceTrack && activeRace?.status === "lobby"
                  ? `${track.emoji} ĐANG MỞ ĐUA!`
                  : `${track.emoji} ${track.domain === "sea" ? "Đua Ca Nô 360°" : "Đua F1 Đại Lộ"}`
              }
              subtext="[E] Tham gia chặng đua"
              borderHex={track.accentHex}
              scaleX={3.1}
              scaleY={0.82}
            />
          </group>
        );
      })}

      {/* Vòm Cổng Checkpoint Hologram & Hộp Vật Phẩm ? Code Boost khi chặng đua đang mở */}
      {activeTrack &&
        activeRace &&
        activeRace.status !== "finished" &&
        activeTrack.checkpoints.map((cp, idx) => {
          const isTarget =
            selfNextCheckpointIndex === null || selfNextCheckpointIndex === idx;
          const baseY = activeTrack.domain === "sea" ? -1.02 : 0;
          const ringColor = isTarget ? activeTrack.accentHex : "#64748B";

          return (
            <group
              key={`${activeTrack.id}-cp-${cp.index}`}
              position={[cp.x, baseY, cp.z]}
              rotation={[0, cp.yaw, 0]}
            >
              <mesh
                ref={(el) => {
                  ringRefs.current[idx] = el;
                }}
                position={[0, 2.8, 0]}
              >
                <torusGeometry args={[3.1, isTarget ? 0.18 : 0.09, 10, 28]} />
                <meshStandardMaterial
                  color={ringColor}
                  emissive={ringColor}
                  emissiveIntensity={isTarget ? 1.5 : 0.35}
                  transparent
                  opacity={isTarget ? 0.92 : 0.42}
                />
              </mesh>

              {isTarget && (
                <SpritePillLabel
                  position={[0, 6.4, 0]}
                  text={`🎯 Cổng #${cp.index + 1}`}
                  subtext={cp.hasBoostBox ? "Hộp ? Nitro" : "Điểm mốc"}
                  borderHex={activeTrack.accentHex}
                  scaleX={2.6}
                  scaleY={0.74}
                />
              )}

              {/* Hộp Vật Phẩm ? Code Boost (kiểu Mario Kart) */}
              {cp.hasBoostBox && (
                <mesh
                  ref={(el) => {
                    boostCubeRefs.current[idx] = el;
                  }}
                  position={[0, 1.65, 0]}
                >
                  <octahedronGeometry args={[0.72, 0]} />
                  <meshStandardMaterial
                    color="#FDE047"
                    emissive="#F59E0B"
                    emissiveIntensity={1.35}
                    metalness={0.3}
                    roughness={0.18}
                  />
                </mesh>
              )}
            </group>
          );
        })}
    </group>
  );
});
