"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

import { EMOTE_BY_ID } from "@/lib/classroom3d/emotes";
import type { CityVehicleId } from "@/lib/classroom3d/city-life";
import type { AvatarConfig, EmoteId, PetId } from "@/lib/classroom3d/types";

import { AvatarOverheadSprite } from "./sprite-label-3d";

interface CharacterMeshProps {
  avatar: AvatarConfig;
  isMoving: boolean;
  isRunning: boolean;
  isJumping: boolean;
  isDashing?: boolean;
  isSeated: boolean;
  isSwimming?: boolean;
  emote: EmoteId | null;
  role: "teacher" | "student";
  scale?: number;
}

/** Hình khối 3D mái tóc (10 phong cách Cozy Stylized Low-Poly). */
function HairMesh({ style, color }: { style: AvatarConfig["hairStyle"]; color: string }) {
  const mat = <meshStandardMaterial color={color} roughness={0.62} />;

  switch (style) {
    case "spiky":
      return (
        <group position={[0, 0.25, 0]}>
          <mesh position={[0, 0.02, -0.02]}>
            <sphereGeometry args={[0.31, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
            {mat}
          </mesh>
          {[-0.14, 0, 0.14].map((x, idx) => (
            <mesh key={idx} position={[x, 0.22, idx === 1 ? 0.08 : -0.02]} rotation={[0.25, 0, -x * 1.4]}>
              <coneGeometry args={[0.09, 0.26, 6]} />
              {mat}
            </mesh>
          ))}
        </group>
      );
    case "bob":
      return (
        <group position={[0, 0.08, -0.02]}>
          <mesh position={[0, 0.18, 0]}>
            <sphereGeometry args={[0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65]} />
            {mat}
          </mesh>
          <mesh position={[-0.27, -0.02, -0.02]}>
            <capsuleGeometry args={[0.09, 0.24, 6, 8]} />
            {mat}
          </mesh>
          <mesh position={[0.27, -0.02, -0.02]}>
            <capsuleGeometry args={[0.09, 0.24, 6, 8]} />
            {mat}
          </mesh>
          <mesh position={[0, -0.03, -0.24]}>
            <boxGeometry args={[0.52, 0.34, 0.14]} />
            {mat}
          </mesh>
        </group>
      );
    case "ponytail":
      return (
        <group position={[0, 0.22, 0]}>
          <mesh position={[0, 0.04, -0.01]}>
            <sphereGeometry args={[0.31, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            {mat}
          </mesh>
          <mesh position={[0, 0.06, -0.34]} rotation={[-0.5, 0, 0]}>
            <capsuleGeometry args={[0.095, 0.3, 6, 8]} />
            {mat}
          </mesh>
        </group>
      );
    case "curly":
      return (
        <group position={[0, 0.24, -0.02]}>
          {[
            [0, 0.12, 0],
            [-0.2, 0.06, 0.05],
            [0.2, 0.06, 0.05],
            [-0.18, 0.06, -0.15],
            [0.18, 0.06, -0.15],
            [0, 0.06, -0.22],
          ].map(([x, y, z], idx) => (
            <mesh key={idx} position={[x, y, z]}>
              <sphereGeometry args={[0.16, 10, 10]} />
              {mat}
            </mesh>
          ))}
        </group>
      );
    case "twin_buns":
      return (
        <group position={[0, 0.23, 0]}>
          <mesh position={[0, 0.03, -0.01]}>
            <sphereGeometry args={[0.31, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            {mat}
          </mesh>
          <mesh position={[-0.28, 0.18, -0.04]}>
            <sphereGeometry args={[0.13, 12, 12]} />
            {mat}
          </mesh>
          <mesh position={[0.28, 0.18, -0.04]}>
            <sphereGeometry args={[0.13, 12, 12]} />
            {mat}
          </mesh>
        </group>
      );
    case "wavy":
      return (
        <group position={[0, 0.12, -0.04]}>
          <mesh position={[0, 0.14, 0.02]}>
            <sphereGeometry args={[0.32, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
            {mat}
          </mesh>
          <mesh position={[0, -0.16, -0.22]}>
            <capsuleGeometry args={[0.22, 0.28, 6, 10]} />
            {mat}
          </mesh>
        </group>
      );
    case "side_part":
      return (
        <group position={[0, 0.24, 0]}>
          <mesh position={[0, 0.02, -0.01]}>
            <sphereGeometry args={[0.315, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            {mat}
          </mesh>
          <mesh position={[0.08, 0.08, 0.2]} rotation={[0.2, 0.2, -0.25]}>
            <capsuleGeometry args={[0.07, 0.22, 6, 8]} />
            {mat}
          </mesh>
        </group>
      );
    case "buzz":
      return (
        <mesh position={[0, 0.24, -0.01]}>
          <sphereGeometry args={[0.305, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
          {mat}
        </mesh>
      );
    case "anime_tuft":
      return (
        <group position={[0, 0.24, 0]}>
          <mesh position={[0, 0.02, -0.02]}>
            <sphereGeometry args={[0.315, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
            {mat}
          </mesh>
          <mesh position={[0.02, 0.28, 0.05]} rotation={[0.35, 0, -0.35]}>
            <coneGeometry args={[0.06, 0.25, 6]} />
            {mat}
          </mesh>
          <mesh position={[-0.12, 0.05, 0.24]} rotation={[0.7, 0, 0.3]}>
            <coneGeometry args={[0.07, 0.18, 5]} />
            {mat}
          </mesh>
        </group>
      );
    case "long_straight":
      return (
        <group position={[0, 0.14, -0.02]}>
          <mesh position={[0, 0.12, 0.01]}>
            <sphereGeometry args={[0.322, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
            {mat}
          </mesh>
          <mesh position={[0, 0.16, 0.25]} rotation={[0.22, 0, 0]}>
            <boxGeometry args={[0.38, 0.11, 0.12]} />
            {mat}
          </mesh>
          <mesh position={[-0.27, -0.06, 0.04]}>
            <capsuleGeometry args={[0.075, 0.32, 6, 8]} />
            {mat}
          </mesh>
          <mesh position={[0.27, -0.06, 0.04]}>
            <capsuleGeometry args={[0.075, 0.32, 6, 8]} />
            {mat}
          </mesh>
          <mesh position={[0, -0.18, -0.24]}>
            <boxGeometry args={[0.54, 0.62, 0.16]} />
            {mat}
          </mesh>
        </group>
      );
    case "twin_tails":
      return (
        <group position={[0, 0.22, 0]}>
          <mesh position={[0, 0.04, -0.01]}>
            <sphereGeometry args={[0.315, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            {mat}
          </mesh>
          <mesh position={[0, 0.07, 0.23]} rotation={[0.25, 0, 0]}>
            <boxGeometry args={[0.36, 0.1, 0.12]} />
            {mat}
          </mesh>
          {[-0.33, 0.33].map((tx, idx) => (
            <group key={idx} position={[tx, 0.02, -0.06]} rotation={[0.15, 0, tx < 0 ? 0.32 : -0.32]}>
              <mesh position={[0, 0.1, 0]}>
                <sphereGeometry args={[0.065, 8, 8]} />
                <meshStandardMaterial color="#FB7185" roughness={0.4} />
              </mesh>
              <mesh position={[0, -0.12, 0]}>
                <capsuleGeometry args={[0.085, 0.32, 6, 8]} />
                {mat}
              </mesh>
            </group>
          ))}
        </group>
      );
    case "neat":
    default:
      return (
        <group position={[0, 0.24, 0]}>
          <mesh position={[0, 0.03, -0.01]}>
            <sphereGeometry args={[0.315, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            {mat}
          </mesh>
          <mesh position={[0, 0.06, 0.22]} rotation={[0.3, 0, 0]}>
            <boxGeometry args={[0.38, 0.1, 0.14]} />
            {mat}
          </mesh>
        </group>
      );
  }
}

/** Phụ kiện đầu (Phase 3): mũ lưỡi trai, mũ tốt nghiệp, tai nghe gaming, tai mèo, vương miện. */
function HeadAccessoryMesh({ type }: { type: AvatarConfig["headAccessory"] }) {
  switch (type) {
    case "cap":
      return (
        <group position={[0, 0.34, 0.02]}>
          <mesh>
            <sphereGeometry args={[0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
            <meshStandardMaterial color="#5346E3" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.02, 0.26]} rotation={[0.12, 0, 0]}>
            <boxGeometry args={[0.36, 0.04, 0.26]} />
            <meshStandardMaterial color="#372AC0" roughness={0.45} />
          </mesh>
        </group>
      );
    case "grad_cap":
      return (
        <group position={[0, 0.46, 0]}>
          <mesh rotation={[0, Math.PI / 4, 0]}>
            <boxGeometry args={[0.54, 0.04, 0.54]} />
            <meshStandardMaterial color="#1E293B" roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.08, 0]}>
            <cylinderGeometry args={[0.24, 0.27, 0.14, 12]} />
            <meshStandardMaterial color="#1E293B" roughness={0.5} />
          </mesh>
          <mesh position={[0.26, -0.08, 0.08]}>
            <cylinderGeometry args={[0.025, 0.035, 0.22, 6]} />
            <meshStandardMaterial color="#FACC15" emissive="#F59E0B" emissiveIntensity={0.35} />
          </mesh>
        </group>
      );
    case "headphones":
      return (
        <group position={[0, 0.18, 0]}>
          <mesh rotation={[0, 0, 0]}>
            <torusGeometry args={[0.34, 0.035, 8, 20, Math.PI]} />
            <meshStandardMaterial color="#1E293B" metalness={0.4} roughness={0.3} />
          </mesh>
          <mesh position={[-0.33, -0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.11, 0.11, 0.08, 14]} />
            <meshStandardMaterial color="#6D5BFF" emissive="#6D5BFF" emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[0.33, -0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.11, 0.11, 0.08, 14]} />
            <meshStandardMaterial color="#6D5BFF" emissive="#6D5BFF" emissiveIntensity={0.45} />
          </mesh>
        </group>
      );
    case "cat_ears":
      return (
        <group position={[0, 0.43, 0.02]}>
          <mesh position={[-0.18, 0, 0]} rotation={[0, 0, 0.24]}>
            <coneGeometry args={[0.1, 0.2, 4]} />
            <meshStandardMaterial color="#F472B6" roughness={0.5} />
          </mesh>
          <mesh position={[0.18, 0, 0]} rotation={[0, 0, -0.24]}>
            <coneGeometry args={[0.1, 0.2, 4]} />
            <meshStandardMaterial color="#F472B6" roughness={0.5} />
          </mesh>
        </group>
      );
    case "crown":
      return (
        <group position={[0, 0.47, 0]}>
          <mesh>
            <cylinderGeometry args={[0.2, 0.18, 0.14, 8]} />
            <meshStandardMaterial
              color="#FACC15"
              metalness={0.65}
              roughness={0.22}
              emissive="#F59E0B"
              emissiveIntensity={0.25}
            />
          </mesh>
          {[-0.13, 0, 0.13].map((x, i) => (
            <mesh key={i} position={[x, 0.11, 0.13]}>
              <coneGeometry args={[0.055, 0.12, 4]} />
              <meshStandardMaterial color="#FDE047" metalness={0.7} roughness={0.2} />
            </mesh>
          ))}
        </group>
      );
    case "none":
    default:
      return null;
  }
}

/** Kính mắt (Phase 3): kính cận, kính râm pixel, kính VR Holo. */
function EyewearMesh({ type }: { type: AvatarConfig["eyewear"] }) {
  switch (type) {
    case "glasses":
      return (
        <group position={[0, 0.18, 0.28]}>
          <mesh position={[-0.11, 0, 0]}>
            <torusGeometry args={[0.075, 0.014, 8, 16]} />
            <meshStandardMaterial color="#1E293B" metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[0.11, 0, 0]}>
            <torusGeometry args={[0.075, 0.014, 8, 16]} />
            <meshStandardMaterial color="#1E293B" metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.07, 0.018, 0.018]} />
            <meshStandardMaterial color="#1E293B" />
          </mesh>
        </group>
      );
    case "pixel_shades":
      return (
        <group position={[0, 0.18, 0.29]}>
          <mesh position={[-0.11, 0, 0]}>
            <boxGeometry args={[0.16, 0.09, 0.03]} />
            <meshStandardMaterial color="#0F172A" metalness={0.7} roughness={0.15} />
          </mesh>
          <mesh position={[0.11, 0, 0]}>
            <boxGeometry args={[0.16, 0.09, 0.03]} />
            <meshStandardMaterial color="#0F172A" metalness={0.7} roughness={0.15} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.08, 0.03, 0.03]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
        </group>
      );
    case "vr_visor":
      return (
        <mesh position={[0, 0.19, 0.24]}>
          <boxGeometry args={[0.48, 0.16, 0.18]} />
          <meshStandardMaterial
            color="#0EA5E9"
            emissive="#38BDF8"
            emissiveIntensity={0.65}
            metalness={0.5}
            roughness={0.15}
          />
        </mesh>
      );
    case "none":
    default:
      return null;
  }
}

/** Balo / Cánh / Jetpack phía sau lưng nhân vật (Phase 3). */
function BackpackMesh({ type }: { type: AvatarConfig["backpack"] }) {
  switch (type) {
    case "studio_pack":
      return (
        <group position={[0, 0.88, -0.26]}>
          <mesh castShadow>
            <boxGeometry args={[0.36, 0.42, 0.18]} />
            <meshStandardMaterial color="#312E81" roughness={0.55} />
          </mesh>
          <mesh position={[0, -0.08, -0.09]}>
            <boxGeometry args={[0.26, 0.18, 0.05]} />
            <meshStandardMaterial color="#6D5BFF" roughness={0.45} />
          </mesh>
        </group>
      );
    case "jetpack":
      return (
        <group position={[0, 0.9, -0.26]}>
          {[-0.12, 0.12].map((x, i) => (
            <group key={i} position={[x, 0, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.08, 0.09, 0.42, 10]} />
                <meshStandardMaterial color="#E2E8F0" metalness={0.6} roughness={0.25} />
              </mesh>
              <mesh position={[0, -0.25, 0]}>
                <coneGeometry args={[0.075, 0.16, 8]} />
                <meshStandardMaterial
                  color="#38BDF8"
                  emissive="#0EA5E9"
                  emissiveIntensity={1.2}
                />
              </mesh>
            </group>
          ))}
        </group>
      );
    case "star_wings":
      return (
        <group position={[0, 0.96, -0.24]}>
          <mesh position={[-0.3, 0.05, -0.05]} rotation={[0, -0.35, 0.35]}>
            <boxGeometry args={[0.45, 0.24, 0.04]} />
            <meshStandardMaterial
              color="#FDE047"
              emissive="#F59E0B"
              emissiveIntensity={0.45}
            />
          </mesh>
          <mesh position={[0.3, 0.05, -0.05]} rotation={[0, 0.35, -0.35]}>
            <boxGeometry args={[0.45, 0.24, 0.04]} />
            <meshStandardMaterial
              color="#FDE047"
              emissive="#F59E0B"
              emissiveIntensity={0.45}
            />
          </mesh>
        </group>
      );
    case "none":
    default:
      return null;
  }
}

/** 4 Thú cưng Lập trình 3D chạy lon ton/bay lơ lửng theo sau nhân vật (Phase 3). */
export function CodingPetMesh({
  pet,
  isMoving,
}: {
  pet: PetId;
  isMoving: boolean;
}) {
  const petRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!petRef.current) return;
    const t = clock.getElapsedTime();
    const bobSpeed = isMoving ? 8 : 3.2;
    const baseY = pet === "luma_robot" || pet === "pixel_dragon" ? 0.85 : 0.26;
    petRef.current.position.y = baseY + Math.sin(t * bobSpeed) * (isMoving ? 0.12 : 0.07);
    petRef.current.rotation.y = Math.sin(t * 2) * 0.22;
  });

  if (pet === "none") return null;

  return (
    <group ref={petRef} position={[-0.85, 0.3, -0.55]}>
      {pet === "rubber_duck" && (
        <group>
          <mesh castShadow>
            <sphereGeometry args={[0.2, 12, 10]} />
            <meshStandardMaterial color="#FACC15" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.18, 0.12]} castShadow>
            <sphereGeometry args={[0.14, 12, 10]} />
            <meshStandardMaterial color="#FDE047" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.16, 0.26]}>
            <boxGeometry args={[0.1, 0.05, 0.12]} />
            <meshStandardMaterial color="#F97316" roughness={0.4} />
          </mesh>
          <mesh position={[-0.06, 0.22, 0.22]}>
            <sphereGeometry args={[0.025, 8, 8]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          <mesh position={[0.06, 0.22, 0.22]}>
            <sphereGeometry args={[0.025, 8, 8]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
        </group>
      )}

      {pet === "luma_robot" && (
        <group>
          <mesh castShadow>
            <boxGeometry args={[0.34, 0.3, 0.3]} />
            <meshStandardMaterial color="#F8FAFC" metalness={0.35} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.01, 0.155]}>
            <boxGeometry args={[0.26, 0.16, 0.02]} />
            <meshStandardMaterial
              color="#5346E3"
              emissive="#6D5BFF"
              emissiveIntensity={0.95}
            />
          </mesh>
          <mesh position={[0, 0.24, 0]}>
            <sphereGeometry args={[0.055, 8, 8]} />
            <meshStandardMaterial
              color="#FACC15"
              emissive="#FACC15"
              emissiveIntensity={1.1}
            />
          </mesh>
        </group>
      )}

      {pet === "coder_cat" && (
        <group>
          <mesh castShadow>
            <capsuleGeometry args={[0.15, 0.16, 6, 8]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.2, 0.1]} castShadow>
            <sphereGeometry args={[0.15, 12, 10]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.55} />
          </mesh>
          <mesh position={[-0.09, 0.34, 0.1]}>
            <coneGeometry args={[0.055, 0.11, 4]} />
            <meshStandardMaterial color="#F472B6" />
          </mesh>
          <mesh position={[0.09, 0.34, 0.1]}>
            <coneGeometry args={[0.055, 0.11, 4]} />
            <meshStandardMaterial color="#F472B6" />
          </mesh>
          <mesh position={[0, 0.07, 0.12]}>
            <torusGeometry args={[0.12, 0.025, 6, 12]} />
            <meshStandardMaterial color="#6D5BFF" />
          </mesh>
        </group>
      )}

      {pet === "pixel_dragon" && (
        <group>
          <mesh castShadow>
            <boxGeometry args={[0.26, 0.24, 0.32]} />
            <meshStandardMaterial color="#10B981" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.15, 0.18]}>
            <boxGeometry args={[0.22, 0.2, 0.22]} />
            <meshStandardMaterial color="#34D399" roughness={0.4} />
          </mesh>
          <mesh position={[-0.24, 0.12, 0]} rotation={[0, 0, 0.4]}>
            <boxGeometry args={[0.26, 0.04, 0.2]} />
            <meshStandardMaterial color="#FACC15" emissive="#F59E0B" emissiveIntensity={0.3} />
          </mesh>
          <mesh position={[0.24, 0.12, 0]} rotation={[0, 0, -0.4]}>
            <boxGeometry args={[0.26, 0.04, 0.2]} />
            <meshStandardMaterial color="#FACC15" emissive="#F59E0B" emissiveIntensity={0.3} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/** Hiệu ứng hạt 3D cho 9 Emote vui (Pháo hoa, Tim bay, Hào quang Coder, Giơ tay...). */
function EmoteParticles3D({ emote }: { emote: EmoteId | null }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current || !emote) return;
    const t = clock.getElapsedTime();
    groupRef.current.rotation.y = t * 2.2;
    groupRef.current.position.y = Math.sin(t * 4) * 0.08;
  });

  if (!emote) return null;

  if (emote === "raise_hand") {
    return (
      <group ref={groupRef} position={[0, 2.25, 0]}>
        <mesh>
          <octahedronGeometry args={[0.18, 0]} />
          <meshStandardMaterial
            color="#FACC15"
            emissive="#F59E0B"
            emissiveIntensity={1.2}
          />
        </mesh>
        <mesh position={[0, -0.8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.52, 0.64, 24]} />
          <meshBasicMaterial color="#FACC15" side={THREE.DoubleSide} transparent opacity={0.65} />
        </mesh>
      </group>
    );
  }

  if (emote === "fireworks" || emote === "done") {
    const colors =
      emote === "done"
        ? ["#10B981", "#34D399", "#FACC15", "#6EE7B7"]
        : ["#EC4899", "#FACC15", "#38BDF8", "#A855F7", "#10B981"];
    return (
      <group ref={groupRef} position={[0, 1.9, 0]}>
        {colors.map((c, idx) => {
          const angle = (idx / colors.length) * Math.PI * 2;
          return (
            <mesh
              key={idx}
              position={[Math.cos(angle) * 0.62, (idx % 2) * 0.25, Math.sin(angle) * 0.62]}
            >
              <dodecahedronGeometry args={[0.1, 0]} />
              <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.1} />
            </mesh>
          );
        })}
      </group>
    );
  }

  if (emote === "heart") {
    return (
      <group ref={groupRef} position={[0, 2.05, 0]}>
        {[0, 2.1, 4.2].map((a, idx) => (
          <mesh key={idx} position={[Math.cos(a) * 0.45, idx * 0.18, Math.sin(a) * 0.45]}>
            <octahedronGeometry args={[0.11, 0]} />
            <meshStandardMaterial color="#F43F5E" emissive="#FB7185" emissiveIntensity={1} />
          </mesh>
        ))}
      </group>
    );
  }

  if (emote === "speed_coder") {
    return (
      <group ref={groupRef} position={[0, 0.9, 0]}>
        <mesh rotation={[Math.PI / 2, 0.2, 0]}>
          <torusGeometry args={[0.68, 0.035, 8, 28]} />
          <meshStandardMaterial color="#FACC15" emissive="#F59E0B" emissiveIntensity={1.2} />
        </mesh>
        <mesh rotation={[Math.PI / 2, -0.3, 0]}>
          <torusGeometry args={[0.58, 0.025, 8, 28]} />
          <meshStandardMaterial color="#8B5CF6" emissive="#6D5BFF" emissiveIntensity={1.2} />
        </mesh>
      </group>
    );
  }

  if (emote === "thinking") {
    return (
      <group ref={groupRef} position={[0.45, 1.95, 0]}>
        {[0.06, 0.1, 0.14].map((r, i) => (
          <mesh key={i} position={[i * 0.12, i * 0.14, 0]}>
            <sphereGeometry args={[r, 10, 10]} />
            <meshStandardMaterial color="#E0E7FF" emissive="#818CF8" emissiveIntensity={0.4} />
          </mesh>
        ))}
      </group>
    );
  }

  return null;
}

/**
 * Thân nhân vật 3D Chibi có khớp tay/chân động — tái sử dụng cho cả phòng 3D lẫn Avatar Studio 360°.
 */
export function AvatarCharacterMesh({
  avatar,
  isMoving,
  isRunning,
  isJumping,
  isDashing = false,
  isSeated,
  isSwimming = false,
  emote,
  role,
  scale = 1,
}: CharacterMeshProps) {
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const eyesRef = useRef<THREE.Group>(null);
  const auraRef = useRef<THREE.Mesh>(null);
  const rippleRef = useRef<THREE.Mesh>(null);

  const isFemale = avatar.gender === "female";
  const outfit = isSwimming
    ? "summer_swim"
    : (avatar.outfitStyle ?? (isFemale ? "pleated_skirt" : "hoodie"));

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (auraRef.current) {
      auraRef.current.rotation.z = t * 1.4;
    }
    if (rippleRef.current) {
      const s = 0.92 + Math.sin(t * 4.2) * 0.14;
      rippleRef.current.scale.set(s, s, 1);
    }

    // Nháy mắt tự nhiên dễ thương mỗi ~3.8 giây
    if (eyesRef.current) {
      const blinkCycle = t % 3.8;
      const blinkScaleY =
        blinkCycle > 3.64 && blinkCycle < 3.76 ? 0.14 : 1;
      eyesRef.current.scale.set(1, blinkScaleY, 1);
    }

    // Hoạt ảnh toàn thân (nhún khi đi/chạy, lắc lư khi nhảy ăn mừng, ngồi thấp xuống ghế)
    if (bodyRef.current) {
      if (isSeated) {
        bodyRef.current.position.y = -0.18;
        bodyRef.current.rotation.z = 0;
        bodyRef.current.rotation.x = 0;
      } else if (isSwimming) {
        bodyRef.current.position.y = Math.sin(t * 3.4) * 0.05;
        bodyRef.current.rotation.x = isMoving ? 0.34 : 0.08;
        bodyRef.current.rotation.z = Math.sin(t * 2.6) * 0.05;
      } else if (isDashing) {
        bodyRef.current.position.y = 0.08;
        bodyRef.current.rotation.x = 0.28;
        bodyRef.current.rotation.z = 0;
      } else if (emote === "dance") {
        bodyRef.current.position.y = Math.abs(Math.sin(t * 7)) * 0.16;
        bodyRef.current.rotation.z = Math.sin(t * 7) * 0.14;
        bodyRef.current.rotation.x = 0;
      } else if (isMoving) {
        const freq = isRunning ? 13 : 9;
        bodyRef.current.position.y = Math.abs(Math.sin(t * freq)) * 0.08;
        bodyRef.current.rotation.z = Math.sin(t * freq) * 0.05;
        bodyRef.current.rotation.x = isRunning ? 0.12 : 0.05;
      } else {
        bodyRef.current.position.y = Math.sin(t * 2.5) * 0.025;
        bodyRef.current.rotation.z = 0;
        bodyRef.current.rotation.x = 0;
      }
    }

    if (headRef.current) {
      headRef.current.rotation.y =
        emote === "thinking" ? Math.sin(t * 2) * 0.28 : Math.sin(t * 1.3) * 0.06;
      headRef.current.rotation.x = isSeated ? 0.14 : 0;
    }

    const swingFreq = isRunning ? 13 : 9;
    const swingAmp = isMoving ? (isRunning ? 0.78 : 0.5) : 0;

    if (leftArmRef.current && rightArmRef.current) {
      if (emote === "raise_hand") {
        rightArmRef.current.rotation.x = -Math.PI + 0.15;
        rightArmRef.current.rotation.z = -0.15;
        leftArmRef.current.rotation.x = 0.1;
        leftArmRef.current.rotation.z = 0.15;
      } else if (emote === "clap") {
        const clap = Math.sin(t * 14) * 0.25;
        leftArmRef.current.rotation.x = -1.1;
        rightArmRef.current.rotation.x = -1.1;
        leftArmRef.current.rotation.z = -0.35 + clap;
        rightArmRef.current.rotation.z = 0.35 - clap;
      } else if (emote === "dance" || emote === "done") {
        leftArmRef.current.rotation.x = -2.2 + Math.sin(t * 9) * 0.45;
        rightArmRef.current.rotation.x = -2.2 - Math.sin(t * 9) * 0.45;
        leftArmRef.current.rotation.z = 0.35;
        rightArmRef.current.rotation.z = -0.35;
      } else if (emote === "boba") {
        rightArmRef.current.rotation.x = -1.05;
        rightArmRef.current.rotation.z = -0.1;
        leftArmRef.current.rotation.x = 0.1;
        leftArmRef.current.rotation.z = 0.12;
      } else if (isSwimming) {
        const swimCycle = t * (isMoving ? 7.5 : 3.5);
        leftArmRef.current.rotation.x = -1.25 + Math.cos(swimCycle) * 0.45;
        rightArmRef.current.rotation.x = -1.25 + Math.cos(swimCycle) * 0.45;
        leftArmRef.current.rotation.z = 0.55 + Math.sin(swimCycle) * 0.45;
        rightArmRef.current.rotation.z = -0.55 - Math.sin(swimCycle) * 0.45;
      } else if (isSeated) {
        // Gõ phím lạch cạch cực dễ thương!
        const typeSpeed = emote === "speed_coder" ? 24 : 13;
        leftArmRef.current.rotation.x = -1.15 + Math.sin(t * typeSpeed) * 0.14;
        rightArmRef.current.rotation.x = -1.15 + Math.cos(t * typeSpeed) * 0.14;
        leftArmRef.current.rotation.z = -0.12;
        rightArmRef.current.rotation.z = 0.12;
      } else if (isJumping) {
        leftArmRef.current.rotation.x = -2.3;
        rightArmRef.current.rotation.x = -2.3;
        leftArmRef.current.rotation.z = 0.3;
        rightArmRef.current.rotation.z = -0.3;
      } else {
        leftArmRef.current.rotation.x = Math.sin(t * swingFreq) * swingAmp;
        rightArmRef.current.rotation.x = -Math.sin(t * swingFreq) * swingAmp;
        leftArmRef.current.rotation.z = 0.14;
        rightArmRef.current.rotation.z = -0.14;
      }
    }

    if (leftLegRef.current && rightLegRef.current) {
      if (isSeated) {
        leftLegRef.current.rotation.x = -1.35;
        rightLegRef.current.rotation.x = -1.35;
      } else if (isJumping) {
        leftLegRef.current.rotation.x = -0.35;
        rightLegRef.current.rotation.x = 0.25;
      } else {
        leftLegRef.current.rotation.x = -Math.sin(t * swingFreq) * swingAmp;
        rightLegRef.current.rotation.x = Math.sin(t * swingFreq) * swingAmp;
      }
    }
  });

  const bodyScale = role === "teacher" ? scale * 1.07 : scale;

  return (
    <group scale={bodyScale}>
      {/* Vòng hào quang chân (Phase 3) */}
      {avatar.trailAura !== "none" && (
        <mesh ref={auraRef} position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.45, 0.58, 24]} />
          <meshBasicMaterial
            color={avatar.trailAura === "sparkle" ? "#FACC15" : "#6D5BFF"}
            transparent
            opacity={0.72}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Vòng sóng nước lấp lánh quanh người khi đang bơi dưới Hồ Bơi Resort */}
      {isSwimming && (
        <mesh
          ref={rippleRef}
          position={[0, 0.58, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.42, 0.66, 28]} />
          <meshBasicMaterial
            color="#E0F2FE"
            transparent
            opacity={0.78}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      <group ref={bodyRef}>
        <group scale={isFemale ? [0.93, 1, 0.94] : [1, 1, 1]}>
          <mesh position={[0, 0.85, 0]} castShadow>
            <capsuleGeometry args={[0.255, 0.34, 10, 18]} />
            <meshStandardMaterial color={avatar.shirtColor} roughness={0.44} />
          </mesh>

          {outfit === "hoodie" && (
            <>
              <mesh position={[0, 1.14, -0.02]} rotation={[Math.PI / 2 + 0.12, 0, 0]}>
                <torusGeometry args={[0.19, 0.055, 8, 18]} />
                <meshStandardMaterial color={avatar.shirtColor} roughness={0.48} />
              </mesh>
              <mesh position={[0, 0.72, 0.22]}>
                <boxGeometry args={[0.26, 0.15, 0.06]} />
                <meshStandardMaterial color="#0F172A" transparent opacity={0.14} roughness={0.6} />
              </mesh>
              <mesh position={[-0.06, 0.99, 0.245]}>
                <cylinderGeometry args={[0.01, 0.01, 0.13, 6]} />
                <meshStandardMaterial color="#F8FAFC" />
              </mesh>
              <mesh position={[0.06, 0.99, 0.245]}>
                <cylinderGeometry args={[0.01, 0.01, 0.13, 6]} />
                <meshStandardMaterial color="#F8FAFC" />
              </mesh>
              <mesh position={[0, 0.63, 0]}>
                <cylinderGeometry args={[0.245, 0.24, 0.06, 16]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.5} />
              </mesh>
            </>
          )}

          {outfit === "polo_uniform" && (
            <>
              <mesh position={[0, 1.13, 0.02]}>
                <cylinderGeometry args={[0.18, 0.21, 0.07, 16]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
              </mesh>
              <mesh position={[0, 0.94, 0.245]}>
                <boxGeometry args={[0.065, 0.26, 0.03]} />
                <meshStandardMaterial color="#E07A5F" roughness={0.45} />
              </mesh>
            </>
          )}

          {outfit === "sport_jersey" && (
            <>
              <mesh position={[0, 1.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.18, 0.032, 8, 16]} />
                <meshStandardMaterial color="#FDE047" roughness={0.4} />
              </mesh>
              <mesh position={[-0.045, 0.9, 0.248]}>
                <boxGeometry args={[0.035, 0.2, 0.02]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
              <mesh position={[0.045, 0.9, 0.248]}>
                <torusGeometry args={[0.055, 0.018, 6, 12]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
            </>
          )}

          {outfit === "pleated_skirt" && (
            <>
              <mesh position={[0, 1.12, 0.02]}>
                <cylinderGeometry args={[0.18, 0.21, 0.065, 16]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
              </mesh>
              <mesh position={[0, 1.02, 0.245]}>
                <octahedronGeometry args={[0.055, 0]} />
                <meshStandardMaterial color="#FB7185" roughness={0.4} />
              </mesh>
              <mesh position={[0, 0.56, 0]} castShadow>
                <cylinderGeometry args={[0.23, 0.36, 0.26, 16]} />
                <meshStandardMaterial color={avatar.pantsColor} roughness={0.52} />
              </mesh>
            </>
          )}

          {outfit === "summer_swim" && (
            <>
              <mesh position={[0, 0.74, 0]}>
                <cylinderGeometry args={[0.258, 0.258, 0.09, 16]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
              </mesh>
              {isFemale && (
                <mesh position={[0, 0.58, 0]}>
                  <cylinderGeometry args={[0.24, 0.33, 0.18, 16]} />
                  <meshStandardMaterial color={avatar.shirtColor} roughness={0.4} />
                </mesh>
              )}
            </>
          )}

          <mesh position={[0.12, 0.97, 0.235]}>
            <octahedronGeometry args={[0.042, 0]} />
            <meshStandardMaterial
              color="#FDE047"
              emissive="#F59E0B"
              emissiveIntensity={0.45}
            />
          </mesh>
        </group>

        {/* Balo / Cánh / Jetpack */}
        <BackpackMesh type={avatar.backpack} />

        {/* Đầu Chibi tròn mịn + Tai + Đôi mắt long lanh biết nháy + Nụ cười */}
        <group ref={headRef} position={[0, 1.32, 0]}>
          <mesh position={[0, 0.19, 0]} castShadow>
            <sphereGeometry args={[0.315, 22, 18]} />
            <meshStandardMaterial color={avatar.skinTone} roughness={0.42} />
          </mesh>
          {/* Hai tai nhỏ dễ thương */}
          <mesh position={[-0.3, 0.17, -0.01]}>
            <sphereGeometry args={[0.068, 10, 10]} />
            <meshStandardMaterial color={avatar.skinTone} roughness={0.45} />
          </mesh>
          <mesh position={[0.3, 0.17, -0.01]}>
            <sphereGeometry args={[0.068, 10, 10]} />
            <meshStandardMaterial color={avatar.skinTone} roughness={0.45} />
          </mesh>

          {/* Cụm mắt Chibi long lanh (lòng trắng + tròng tối + 2 đốm sáng phản chiếu + nháy mắt!) */}
          <group ref={eyesRef} position={[0, 0.19, 0.275]}>
            {[-0.105, 0.105].map((ex, idx) => (
              <group key={idx} position={[ex, 0, 0]}>
                {/* Lòng trắng nhẹ */}
                <mesh scale={[1, 1.15, 0.55]}>
                  <sphereGeometry args={[0.052, 12, 12]} />
                  <meshStandardMaterial color="#FFFFFF" roughness={0.2} />
                </mesh>
                {/* Tròng mắt long lanh */}
                <mesh position={[0, 0, 0.018]} scale={[1, 1.12, 0.5]}>
                  <sphereGeometry args={[0.039, 12, 12]} />
                  <meshStandardMaterial color="#172038" roughness={0.12} metalness={0.1} />
                </mesh>
                {/* Điểm sáng lấp lánh (catchlight) */}
                <mesh position={[0.013, 0.015, 0.036]}>
                  <sphereGeometry args={[0.013, 8, 8]} />
                  <meshBasicMaterial color="#FFFFFF" />
                </mesh>
                <mesh position={[-0.012, -0.012, 0.035]}>
                  <sphereGeometry args={[0.007, 6, 6]} />
                  <meshBasicMaterial color="#E0E7FF" />
                </mesh>
                {isFemale && (
                  <mesh
                    position={[idx === 0 ? -0.038 : 0.038, 0.038, 0.022]}
                    rotation={[0, 0, idx === 0 ? 0.45 : -0.45]}
                  >
                    <boxGeometry args={[0.038, 0.01, 0.01]} />
                    <meshBasicMaterial color="#172038" />
                  </mesh>
                )}
              </group>
            ))}
          </group>

          {/* Chân mày mảnh hợp màu tóc */}
          <mesh position={[-0.105, 0.275, 0.27]} rotation={[0, 0, 0.1]}>
            <boxGeometry args={[0.08, 0.016, 0.016]} />
            <meshStandardMaterial color={avatar.hairColor} />
          </mesh>
          <mesh position={[0.105, 0.275, 0.27]} rotation={[0, 0, -0.1]}>
            <boxGeometry args={[0.08, 0.016, 0.016]} />
            <meshStandardMaterial color={avatar.hairColor} />
          </mesh>

          {/* Nụ cười nhỏ dễ thương */}
          <mesh position={[0, 0.105, 0.285]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.036, 0.009, 6, 12, Math.PI]} />
            <meshStandardMaterial color="#B45353" roughness={0.4} />
          </mesh>

          {/* Má hồng phấn mềm */}
          <mesh position={[-0.185, 0.125, 0.245]} scale={[1.2, 0.7, 0.5]}>
            <sphereGeometry args={[0.04, 10, 10]} />
            <meshStandardMaterial color="#FDA4AF" transparent opacity={0.55} />
          </mesh>
          <mesh position={[0.185, 0.125, 0.245]} scale={[1.2, 0.7, 0.5]}>
            <sphereGeometry args={[0.04, 10, 10]} />
            <meshStandardMaterial color="#FDA4AF" transparent opacity={0.55} />
          </mesh>

          <HairMesh style={avatar.hairStyle} color={avatar.hairColor} />
          {isFemale && avatar.headAccessory === "none" && (
            <group position={[0.23, 0.34, 0.14]} rotation={[0, 0.3, -0.35]}>
              <mesh position={[-0.035, 0, 0]}>
                <coneGeometry args={[0.038, 0.07, 4]} />
                <meshStandardMaterial color="#FB7185" roughness={0.35} />
              </mesh>
              <mesh position={[0.035, 0, 0]}>
                <coneGeometry args={[0.038, 0.07, 4]} />
                <meshStandardMaterial color="#FB7185" roughness={0.35} />
              </mesh>
              <mesh>
                <sphereGeometry args={[0.022, 8, 8]} />
                <meshStandardMaterial color="#FDE047" />
              </mesh>
            </group>
          )}
          <HeadAccessoryMesh type={avatar.headAccessory} />
          <EyewearMesh type={avatar.eyewear} />
        </group>

        {/* Tay trái có bo cổ tay trắng */}
        <group ref={leftArmRef} position={[-0.315, 1.07, 0]}>
          <mesh position={[0, -0.17, 0]} castShadow>
            <capsuleGeometry args={[0.075, 0.22, 8, 12]} />
            <meshStandardMaterial color={avatar.shirtColor} roughness={0.45} />
          </mesh>
          <mesh position={[0, -0.29, 0]}>
            <cylinderGeometry args={[0.07, 0.068, 0.045, 10]} />
            <meshStandardMaterial color="#F8FAFC" />
          </mesh>
          <mesh position={[0, -0.35, 0]}>
            <sphereGeometry args={[0.072, 10, 10]} />
            <meshStandardMaterial color={avatar.skinTone} roughness={0.45} />
          </mesh>
        </group>

        {/* Tay phải có bo cổ tay trắng (+ ly trà sữa nếu đang emote boba) */}
        <group ref={rightArmRef} position={[0.315, 1.07, 0]}>
          <mesh position={[0, -0.17, 0]} castShadow>
            <capsuleGeometry args={[0.075, 0.22, 8, 12]} />
            <meshStandardMaterial color={avatar.shirtColor} roughness={0.45} />
          </mesh>
          <mesh position={[0, -0.29, 0]}>
            <cylinderGeometry args={[0.07, 0.068, 0.045, 10]} />
            <meshStandardMaterial color="#F8FAFC" />
          </mesh>
          <mesh position={[0, -0.35, 0]}>
            <sphereGeometry args={[0.072, 10, 10]} />
            <meshStandardMaterial color={avatar.skinTone} roughness={0.45} />
          </mesh>
          {emote === "boba" && (
            <group position={[0, -0.38, 0.14]} rotation={[1.05, 0, 0]}>
              <mesh>
                <cylinderGeometry args={[0.075, 0.055, 0.18, 10]} />
                <meshStandardMaterial color="#FDE68A" roughness={0.35} />
              </mesh>
              <mesh position={[0, 0.12, 0]}>
                <cylinderGeometry args={[0.014, 0.014, 0.14, 6]} />
                <meshStandardMaterial color="#EC4899" />
              </mesh>
            </group>
          )}
        </group>

        {/* Chân trái + Giày Sneaker 2 tông đế trắng */}
        <group ref={leftLegRef} position={[-0.12, 0.52, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.084, 0.24, 8, 12]} />
            <meshStandardMaterial
              color={
                outfit === "pleated_skirt" || outfit === "summer_swim"
                  ? avatar.skinTone
                  : avatar.pantsColor
              }
              roughness={0.52}
            />
          </mesh>
          {outfit === "pleated_skirt" && (
            <mesh position={[0, -0.28, 0]}>
              <cylinderGeometry args={[0.087, 0.084, 0.16, 12]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.45} />
            </mesh>
          )}
          <mesh position={[0, -0.41, 0.04]} castShadow>
            <boxGeometry args={[0.155, 0.085, 0.25]} />
            <meshStandardMaterial color={avatar.shirtColor} roughness={0.4} />
          </mesh>
          <mesh position={[0, -0.465, 0.04]}>
            <boxGeometry args={[0.165, 0.036, 0.265]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
          </mesh>
        </group>

        {/* Chân phải + Giày Sneaker 2 tông đế trắng */}
        <group ref={rightLegRef} position={[0.12, 0.52, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.084, 0.24, 8, 12]} />
            <meshStandardMaterial
              color={
                outfit === "pleated_skirt" || outfit === "summer_swim"
                  ? avatar.skinTone
                  : avatar.pantsColor
              }
              roughness={0.52}
            />
          </mesh>
          {outfit === "pleated_skirt" && (
            <mesh position={[0, -0.28, 0]}>
              <cylinderGeometry args={[0.087, 0.084, 0.16, 12]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.45} />
            </mesh>
          )}
          <mesh position={[0, -0.41, 0.04]} castShadow>
            <boxGeometry args={[0.155, 0.085, 0.25]} />
            <meshStandardMaterial color={avatar.shirtColor} roughness={0.4} />
          </mesh>
          <mesh position={[0, -0.465, 0.04]}>
            <boxGeometry args={[0.165, 0.036, 0.265]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
          </mesh>
        </group>
      </group>

      <CodingPetMesh pet={avatar.pet} isMoving={isMoving && !isSeated} />
      <EmoteParticles3D emote={emote} />
    </group>
  );
}

export interface ClassroomAvatarProps {
  userId: string;
  fullName: string;
  role: "teacher" | "student";
  avatar: AvatarConfig;
  badgeTitle: string | null;
  x: number;
  y: number;
  z: number;
  yaw: number;
  isMoving: boolean;
  isRunning: boolean;
  isJumping: boolean;
  isDashing?: boolean;
  isSeated: boolean;
  isSwimming?: boolean;
  isDriving?: boolean;
  vehicleId?: CityVehicleId;
  emote: EmoteId | null;
  speechBubble: string | null;
  isSpotlighted: boolean;
  isSelf: boolean;
  teamRingHex?: string | null;
  carryingFlagHex?: string | null;
  hideLabels?: boolean;
  onSelect?: () => void;
}

/** Nhân vật hoàn chỉnh đặt trong thế giới 3D, kèm biển tên, bong bóng thoại, vòng đội và cờ. */
export function ClassroomAvatar({
  fullName,
  role,
  avatar,
  x,
  y,
  z,
  yaw,
  isMoving,
  isRunning,
  isJumping,
  isDashing = false,
  isSeated,
  isSwimming = false,
  isDriving = false,
  vehicleId = "convertible",
  emote,
  speechBubble,
  isSpotlighted,
  isSelf,
  teamRingHex = null,
  carryingFlagHex = null,
  hideLabels = false,
  onSelect,
}: ClassroomAvatarProps) {
  const emoteMeta = useMemo(() => (emote ? EMOTE_BY_ID[emote] : null), [emote]);
  const shadowScale = Math.max(0.42, 1 - y * 0.16);

  return (
    <group
      position={[x, y, z]}
      rotation={[0, yaw, 0]}
      onClick={(e) => {
        if (onSelect) {
          e.stopPropagation();
          onSelect();
        }
      }}
    >
      {/* Bóng tròn mềm cố định trên mặt sàn (Contact Shadow) giúp căn nhảy cực chuẩn */}
      <mesh
        position={[0, -y + 0.025, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[shadowScale, shadowScale, 1]}
      >
        <circleGeometry args={[0.46, 20]} />
        <meshBasicMaterial
          color="#0F172A"
          transparent
          opacity={Math.max(0.14, 0.34 - y * 0.05)}
          depthWrite={false}
        />
      </mesh>

      {/* Vòng nhận diện Đội (Xanh / Cam / Đỏ) trong game đồng đội */}
      {teamRingHex && (
        <mesh position={[0, -y + 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.52, 0.7, 28]} />
          <meshBasicMaterial color={teamRingHex} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Cờ Mã Nguồn bay trên lưng khi đang mang cờ về nhà (Capture the Code) */}
      {carryingFlagHex && (
        <group position={[0, 1.85, -0.28]}>
          <mesh position={[0, 0.4, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 1.15, 8]} />
            <meshStandardMaterial color="#F8FAFC" />
          </mesh>
          <mesh position={[0.3, 0.72, 0]}>
            <boxGeometry args={[0.58, 0.36, 0.06]} />
            <meshStandardMaterial
              color={carryingFlagHex}
              emissive={carryingFlagHex}
              emissiveIntensity={1.1}
            />
          </mesh>
        </group>
      )}

      {/* Vòng sáng khi Lướt nhanh Dash */}
      {isDashing && (
        <mesh position={[0, 0.65, -0.35]}>
          <torusGeometry args={[0.42, 0.05, 8, 20]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.8} />
        </mesh>
      )}

      {/* 🏎️ 4 PHƯƠNG TIỆN ĐÔ THỊ 3D (Bấm phím [V] để lái dạo quanh Thành Phố!) */}
      {isDriving && !isSeated && !isSwimming && (
        <group position={[0, 0.04, 0]}>
          {vehicleId === "hoverboard" ? (
            <group>
              <mesh position={[0, 0.14, 0]} castShadow>
                <boxGeometry args={[0.62, 0.08, 1.38]} />
                <meshStandardMaterial color="#0F172A" roughness={0.25} metalness={0.5} />
              </mesh>
              <mesh position={[0, 0.15, 0]}>
                <boxGeometry args={[0.68, 0.04, 1.44]} />
                <meshStandardMaterial
                  color="#22D3EE"
                  emissive="#06B6D4"
                  emissiveIntensity={1.2}
                />
              </mesh>
              {[-0.48, 0.48].map((hz) => (
                <mesh key={hz} position={[0, 0.06, hz]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[0.14, 0.24, 18]} />
                  <meshBasicMaterial color="#38BDF8" side={THREE.DoubleSide} />
                </mesh>
              ))}
            </group>
          ) : vehicleId === "scooter" ? (
            <group>
              <mesh position={[0, 0.16, 0]} castShadow>
                <boxGeometry args={[0.42, 0.08, 1.35]} />
                <meshStandardMaterial color="#10B981" roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.62, 0.52]} rotation={[-0.14, 0, 0]}>
                <cylinderGeometry args={[0.04, 0.045, 0.92, 10]} />
                <meshStandardMaterial color="#E2E8F0" metalness={0.5} />
              </mesh>
              <mesh position={[0, 1.05, 0.46]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.035, 0.035, 0.68, 10]} />
                <meshStandardMaterial color="#1E293B" />
              </mesh>
              <mesh position={[0, 0.96, 0.55]}>
                <sphereGeometry args={[0.08, 10, 10]} />
                <meshStandardMaterial color="#FEF9C3" emissive="#FEF08A" emissiveIntensity={1.2} />
              </mesh>
              {[-0.55, 0.55].map((wz) => (
                <mesh key={wz} position={[0, 0.16, wz]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.16, 0.16, 0.12, 12]} />
                  <meshStandardMaterial color="#0F172A" />
                </mesh>
              ))}
            </group>
          ) : vehicleId === "cyber_car" ? (
            <group>
              <mesh position={[0, 0.34, 0]} castShadow>
                <boxGeometry args={[1.48, 0.38, 2.65]} />
                <meshStandardMaterial color="#1E293B" roughness={0.18} metalness={0.65} />
              </mesh>
              <mesh position={[0, 0.52, -0.1]}>
                <boxGeometry args={[1.22, 0.22, 1.25]} />
                <meshStandardMaterial color="#0F172A" roughness={0.2} metalness={0.7} />
              </mesh>
              {/* Dải đèn Laser ngang toàn đầu & đuôi xe kiểu Cyberpunk */}
              <mesh position={[0, 0.38, 1.34]}>
                <boxGeometry args={[1.38, 0.08, 0.05]} />
                <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={1.6} />
              </mesh>
              <mesh position={[0, 0.4, -1.34]}>
                <boxGeometry args={[1.38, 0.08, 0.05]} />
                <meshStandardMaterial color="#F59E0B" emissive="#EF4444" emissiveIntensity={1.5} />
              </mesh>
              <mesh position={[0, 0.7, 0.4]} rotation={[-0.52, 0, 0]}>
                <boxGeometry args={[1.26, 0.42, 0.06]} />
                <meshStandardMaterial color="#38BDF8" transparent opacity={0.5} roughness={0.08} />
              </mesh>
              {[
                [-0.75, 0.22, 0.82],
                [0.75, 0.22, 0.82],
                [-0.75, 0.22, -0.82],
                [0.75, 0.22, -0.82],
              ].map(([wx, wy, wz], wi) => (
                <mesh key={wi} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.25, 0.25, 0.22, 14]} />
                  <meshStandardMaterial color="#090D16" roughness={0.6} />
                </mesh>
              ))}
            </group>
          ) : (
            <group>
              {/* Thân xe mui trần sơn bóng theo màu áo nhân vật */}
              <mesh position={[0, 0.34, 0]} castShadow>
                <boxGeometry args={[1.36, 0.42, 2.45]} />
                <meshStandardMaterial
                  color={avatar.shirtColor || "#EF4444"}
                  roughness={0.22}
                  metalness={0.35}
                />
              </mesh>
              <mesh position={[0, 0.48, 0.72]}>
                <boxGeometry args={[1.24, 0.16, 0.85]} />
                <meshStandardMaterial
                  color={avatar.shirtColor || "#EF4444"}
                  roughness={0.2}
                  metalness={0.38}
                />
              </mesh>
              <mesh position={[0, 0.66, -1.12]}>
                <boxGeometry args={[1.38, 0.07, 0.28]} />
                <meshStandardMaterial color="#1E293B" roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.46, -0.15]}>
                <boxGeometry args={[1.08, 0.24, 1.05]} />
                <meshStandardMaterial color="#1E293B" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.68, 0.34]} rotation={[-0.45, 0, 0]}>
                <boxGeometry args={[1.2, 0.42, 0.06]} />
                <meshStandardMaterial
                  color="#BAE6FD"
                  transparent
                  opacity={0.55}
                  roughness={0.1}
                />
              </mesh>
              {[-0.46, 0.46].map((lx) => (
                <group key={lx}>
                  <mesh position={[lx, 0.38, 1.24]}>
                    <boxGeometry args={[0.24, 0.12, 0.05]} />
                    <meshStandardMaterial
                      color="#FEF9C3"
                      emissive="#FEF08A"
                      emissiveIntensity={1.2}
                    />
                  </mesh>
                  <mesh position={[lx, 0.38, -1.24]}>
                    <boxGeometry args={[0.26, 0.1, 0.05]} />
                    <meshStandardMaterial
                      color="#EF4444"
                      emissive="#EF4444"
                      emissiveIntensity={1.1}
                    />
                  </mesh>
                </group>
              ))}
              {[
                [-0.7, 0.22, 0.75],
                [0.7, 0.22, 0.75],
                [-0.7, 0.22, -0.75],
                [0.7, 0.22, -0.75],
              ].map(([wx, wy, wz], wi) => (
                <mesh
                  key={wi}
                  position={[wx, wy, wz]}
                  rotation={[0, 0, Math.PI / 2]}
                >
                  <cylinderGeometry args={[0.24, 0.24, 0.2, 14]} />
                  <meshStandardMaterial color="#0F172A" roughness={0.7} />
                </mesh>
              ))}
            </group>
          )}
        </group>
      )}

      <group
        position={[
          0,
          isDriving && !isSeated && !isSwimming
            ? vehicleId === "hoverboard" || vehicleId === "scooter"
              ? 0.2
              : 0.16
            : 0,
          0,
        ]}
      >
        <AvatarCharacterMesh
          avatar={avatar}
          isMoving={isMoving && !isDriving}
          isRunning={isRunning && !isDriving}
          isJumping={isJumping}
          isDashing={isDashing}
          isSeated={
            isSeated ||
            (isDriving &&
              !isSwimming &&
              vehicleId !== "hoverboard" &&
              vehicleId !== "scooter")
          }
          isSwimming={isSwimming}
          emote={emote}
          role={role}
        />
      </group>

      {/* Luồng đèn Spotlight 3D khi trúng Random hoặc đang thuyết trình Demo Day */}
      {isSpotlighted && (
        <group>
          <mesh position={[0, 3.2, 0]}>
            <coneGeometry args={[1.45, 6.4, 24, 1, true]} />
            <meshBasicMaterial
              color="#FACC15"
              transparent
              opacity={0.2}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.85, 1.15, 28]} />
            <meshBasicMaterial color="#FACC15" side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}

      {/* Biển tên + bong bóng thoại + biểu tượng Emote bằng thuần WebGL Sprite (0 lỗi React 19 unmount) */}
      {!hideLabels && (
        <AvatarOverheadSprite
          fullName={fullName}
          role={role}
          isSelf={isSelf}
          emoteLabel={emoteMeta?.label ?? null}
          emoteEmoji={emoteMeta?.emoji ?? null}
          emoteAccentHex={emoteMeta?.accentHex ?? null}
          speechBubble={speechBubble}
        />
      )}
    </group>
  );
}
