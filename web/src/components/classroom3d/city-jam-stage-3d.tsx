"use client";

import { useFrame } from "@react-three/fiber";
import { memo, useRef } from "react";
import * as THREE from "three";

import {
  JAM_INSTRUMENTS,
  JAM_STAGE_CENTER,
  type JamInstrumentId,
} from "@/lib/classroom3d/jam-flycam-director";

import { SpritePillLabel } from "./sprite-label-3d";

/** Sân Khấu Ban Nhạc Mùa Hè 4 Nhạc Cụ Hòa Tấu Realtime cạnh Bãi Biển & Đồi Lửa Trại! */
export const CityJamStage3D = memo(function CityJamStage3D({
  lastPulseByInstrument,
  onSelectInstrument,
}: {
  lastPulseByInstrument: Partial<Record<JamInstrumentId, number>>;
  onSelectInstrument?: (instrument: JamInstrumentId) => void;
}) {
  const waveRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame(() => {
    const now = Date.now();
    JAM_INSTRUMENTS.forEach((inst, idx) => {
      const ring = waveRefs.current[idx];
      if (!ring) return;
      const last = lastPulseByInstrument[inst.id] ?? 0;
      const age = (now - last) / 650;
      if (age >= 0 && age < 1) {
        ring.visible = true;
        const s = 1 + age * 1.65;
        ring.scale.set(s, s, 1);
        const mat = ring.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.85 * (1 - age);
      } else {
        ring.visible = false;
      }
    });
  });

  return (
    <group position={[JAM_STAGE_CENTER.x, 0, JAM_STAGE_CENTER.z]}>
      {/* Bục gỗ sân khấu ngoài trời + viền đèn LED */}
      <mesh position={[0, 0.14, 0]} receiveShadow>
        <boxGeometry args={[10.4, 0.28, 5.4]} />
        <meshStandardMaterial color="#3B2314" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.26, 2.68]}>
        <boxGeometry args={[10.45, 0.08, 0.08]} />
        <meshStandardMaterial
          color="#F59E0B"
          emissive="#F59E0B"
          emissiveIntensity={1.3}
        />
      </mesh>

      {/* Khung vòm đèn sân khấu Concert & 2 Loa Thùng Bass */}
      {[-4.7, 4.7].map((sx) => (
        <group key={sx} position={[sx, 0.28, -1.9]}>
          <mesh position={[0, 2.2, 0]}>
            <cylinderGeometry args={[0.12, 0.14, 4.4, 10]} />
            <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.85, 0.65]}>
            <boxGeometry args={[0.95, 1.65, 0.8]} />
            <meshStandardMaterial color="#0F172A" roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.1, 1.06]}>
            <circleGeometry args={[0.32, 16]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#0EA5E9"
              emissiveIntensity={0.8}
            />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 4.55, -1.9]}>
        <boxGeometry args={[9.8, 0.22, 0.22]} />
        <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.25} />
      </mesh>

      <SpritePillLabel
        position={[0, 5.25, -1.9]}
        text="🎵 SÂN KHẤU BAN NHẠC LỚP"
        subtext="4 bạn cùng hòa tấu phím A S D F G!"
        borderHex="#F59E0B"
        scaleX={3.4}
        scaleY={0.84}
      />

      {/* 4 Bục Nhạc Cụ Phát Sáng Tương Tác */}
      {JAM_INSTRUMENTS.map((inst, idx) => (
        <group
          key={inst.id}
          position={[inst.offsetX, 0.29, inst.offsetZ]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectInstrument?.(inst.id);
          }}
        >
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.88, 24]} />
            <meshStandardMaterial
              color={inst.accentHex}
              emissive={inst.accentHex}
              emissiveIntensity={0.75}
            />
          </mesh>

          {/* Vòng sóng âm lan tỏa khi gảy đàn / đánh trống */}
          <mesh
            ref={(el) => {
              waveRefs.current[idx] = el;
            }}
            visible={false}
            position={[0, 0.04, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[0.85, 1.08, 28]} />
            <meshBasicMaterial
              color={inst.accentHex}
              transparent
              opacity={0.8}
              side={THREE.DoubleSide}
            />
          </mesh>

          <SpritePillLabel
            position={[0, 1.55, 0]}
            text={`${inst.emoji} ${inst.name}`}
            subtext="[E] Lên bục biểu diễn"
            borderHex={inst.accentHex}
            scaleX={2.35}
            scaleY={0.68}
          />
        </group>
      ))}
    </group>
  );
});
