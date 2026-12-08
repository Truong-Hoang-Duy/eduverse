"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

import {
  CLASSROOM_BOOKSHELF_POS,
  CLASSROOM_JUKEBOX_POS,
  CLASSROOM_VENDING_POS,
} from "@/lib/classroom3d/layout";

/** 🕰️ Đồng hồ treo tường 3D chạy đúng giờ hệ thống thật! */
export function LiveWallClock3D({
  position,
}: {
  position: [number, number, number];
}) {
  const hourRef = useRef<THREE.Group>(null);
  const minRef = useRef<THREE.Group>(null);
  const secRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const d = new Date();
    const s = d.getSeconds() + d.getMilliseconds() / 1000;
    const m = d.getMinutes() + s / 60;
    const h = (d.getHours() % 12) + m / 60;
    if (secRef.current) secRef.current.rotation.z = -(s / 60) * Math.PI * 2;
    if (minRef.current) minRef.current.rotation.z = -(m / 60) * Math.PI * 2;
    if (hourRef.current) hourRef.current.rotation.z = -(h / 12) * Math.PI * 2;
  });

  return (
    <group position={position}>
      {/* Khung gỗ sồi bo tròn */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.72, 0.72, 0.14, 28]} />
        <meshStandardMaterial color="#C89F74" roughness={0.45} />
      </mesh>
      {/* Mặt đồng hồ kem sáng */}
      <mesh position={[0, 0, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.62, 0.62, 0.02, 28]} />
        <meshStandardMaterial color="#FCFBF7" roughness={0.3} />
      </mesh>
      {/* 12 cọc giờ mảnh */}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.sin(a) * 0.49, Math.cos(a) * 0.49, 0.1]}
          >
            <boxGeometry args={[i % 3 === 0 ? 0.05 : 0.025, 0.09, 0.02]} />
            <meshStandardMaterial color="#2D3338" />
          </mesh>
        );
      })}
      {/* Kim giờ */}
      <group ref={hourRef} position={[0, 0, 0.11]}>
        <mesh position={[0, 0.16, 0]}>
          <boxGeometry args={[0.05, 0.34, 0.02]} />
          <meshStandardMaterial color="#1E293B" />
        </mesh>
      </group>
      {/* Kim phút */}
      <group ref={minRef} position={[0, 0, 0.12]}>
        <mesh position={[0, 0.22, 0]}>
          <boxGeometry args={[0.035, 0.46, 0.02]} />
          <meshStandardMaterial color="#2B8A9C" />
        </mesh>
      </group>
      {/* Kim giây màu san hô */}
      <group ref={secRef} position={[0, 0, 0.13]}>
        <mesh position={[0, 0.24, 0]}>
          <boxGeometry args={[0.018, 0.5, 0.015]} />
          <meshStandardMaterial color="#E07A5F" />
        </mesh>
      </group>
      <mesh position={[0, 0, 0.14]}>
        <sphereGeometry args={[0.045, 10, 10]} />
        <meshStandardMaterial color="#E07A5F" />
      </mesh>
    </group>
  );
}

/** 🧃 Máy bán nước tự động phong cách Nhật Bản (nhấn E / Click mua nước giải khát!). */
export function JapaneseVendingMachine3D({
  onInteract,
}: {
  onInteract: () => void;
}) {
  return (
    <group
      position={[CLASSROOM_VENDING_POS.x, 0, CLASSROOM_VENDING_POS.z]}
      rotation={[0, -Math.PI / 2, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onInteract();
      }}
    >
      {/* Thân máy kem ấm + phần trên cam san hô dịu */}
      <mesh position={[0, 1.15, 0]} castShadow>
        <boxGeometry args={[1.38, 2.3, 0.92]} />
        <meshStandardMaterial color="#F7F1E5" roughness={0.4} />
      </mesh>
      <mesh position={[0, 2.02, 0.02]}>
        <boxGeometry args={[1.4, 0.56, 0.94]} />
        <meshStandardMaterial color="#E07A5F" roughness={0.42} />
      </mesh>
      {/* Ô kính trưng bày nước phát sáng nhẹ */}
      <mesh position={[-0.14, 1.32, 0.47]}>
        <boxGeometry args={[0.88, 0.92, 0.04]} />
        <meshStandardMaterial
          color="#E0F7FA"
          emissive="#A5F3FC"
          emissiveIntensity={0.45}
          roughness={0.2}
        />
      </mesh>
      {/* 2 hàng lon nước nhiều màu bên trong */}
      {[1.52, 1.14].map((ry, rIdx) =>
        [-0.38, -0.14, 0.1].map((cx, cIdx) => (
          <mesh key={`${rIdx}-${cIdx}`} position={[cx, ry, 0.49]}>
            <cylinderGeometry args={[0.065, 0.065, 0.2, 10]} />
            <meshStandardMaterial
              color={
                (rIdx + cIdx) % 3 === 0
                  ? "#2A9D8F"
                  : (rIdx + cIdx) % 3 === 1
                    ? "#F4A261"
                    : "#E76F51"
              }
            />
          </mesh>
        ))
      )}
      {/* Bảng nút bấm chọn nước */}
      <mesh position={[0.48, 1.25, 0.47]}>
        <boxGeometry args={[0.24, 0.65, 0.04]} />
        <meshStandardMaterial color="#2D3338" roughness={0.4} />
      </mesh>
      {/* Khe lấy nước */}
      <mesh position={[-0.14, 0.44, 0.47]}>
        <boxGeometry args={[0.82, 0.34, 0.06]} />
        <meshStandardMaterial color="#1E293B" />
      </mesh>
    </group>
  );
}

/** 🏆 Kệ sách gỗ sồi + Cúp vàng quay tròn & Quả cầu Code (nhấn E / Click rút bí kíp lập trình!). */
export function TrophyBookshelf3D({
  onInteract,
}: {
  onInteract: () => void;
}) {
  const trophyRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (trophyRef.current) {
      trophyRef.current.rotation.y = clock.getElapsedTime() * 1.1;
    }
  });

  const bookColors = ["#2B8A9C", "#E07A5F", "#E9B44C", "#52B788", "#457B9D"];

  return (
    <group
      position={[CLASSROOM_BOOKSHELF_POS.x, 0, CLASSROOM_BOOKSHELF_POS.z]}
      rotation={[0, -Math.PI / 2, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onInteract();
      }}
    >
      {/* Khung kệ gỗ sồi */}
      <mesh position={[0, 1.1, -0.2]} castShadow>
        <boxGeometry args={[2.1, 2.2, 0.1]} />
        <meshStandardMaterial color="#C8A27A" roughness={0.55} />
      </mesh>
      {[-1.0, 1.0].map((sx, i) => (
        <mesh key={i} position={[sx, 1.1, 0.05]} castShadow>
          <boxGeometry args={[0.1, 2.2, 0.6]} />
          <meshStandardMaterial color="#D6B58F" roughness={0.55} />
        </mesh>
      ))}
      {[0.12, 0.8, 1.48, 2.16].map((sy, i) => (
        <mesh key={i} position={[0, sy, 0.05]} castShadow>
          <boxGeometry args={[2.0, 0.08, 0.58]} />
          <meshStandardMaterial color="#DFC3A0" roughness={0.5} />
        </mesh>
      ))}

      {/* Các dãy sách nhiều màu dịu mắt */}
      {[0.38, 1.06].map((by, row) =>
        bookColors.map((col, idx) => (
          <mesh
            key={`${row}-${idx}`}
            position={[-0.68 + idx * 0.24 + row * 0.12, by, 0.08]}
          >
            <boxGeometry args={[0.15, 0.42 + (idx % 2) * 0.08, 0.36]} />
            <meshStandardMaterial color={col} roughness={0.55} />
          </mesh>
        ))
      )}

      {/* Cúp Ngôi Sao Vàng xoay lấp lánh trên tầng cao */}
      <group ref={trophyRef} position={[-0.38, 1.78, 0.08]}>
        <mesh position={[0, -0.18, 0]}>
          <cylinderGeometry args={[0.14, 0.18, 0.14, 12]} />
          <meshStandardMaterial color="#2D3338" />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <octahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial
            color="#F5C542"
            emissive="#E9B44C"
            emissiveIntensity={0.45}
            metalness={0.55}
            roughness={0.22}
          />
        </mesh>
      </group>

      {/* Quả cầu địa lý công nghệ xanh ngọc */}
      <group position={[0.46, 1.76, 0.08]}>
        <mesh>
          <sphereGeometry args={[0.2, 16, 14]} />
          <meshStandardMaterial
            color="#2B8A9C"
            emissive="#38BDF8"
            emissiveIntensity={0.25}
            roughness={0.3}
          />
        </mesh>
        <mesh position={[0, -0.22, 0]}>
          <cylinderGeometry args={[0.12, 0.14, 0.06, 12]} />
          <meshStandardMaterial color="#C8A27A" />
        </mesh>
      </group>
    </group>
  );
}

/** 🎹 Máy đĩa than Lo-Fi Jukebox (nhấn E / Click bật tắt nhạc lofi chill phòng học!). */
export function VinylJukebox3D({
  playing,
  onToggle,
}: {
  playing: boolean;
  onToggle: () => void;
}) {
  const discRef = useRef<THREE.Mesh>(null);
  const noteRef = useRef<THREE.Group>(null);

  useFrame(({ clock }, dt) => {
    if (discRef.current && playing) {
      discRef.current.rotation.y += dt * 2.6;
    }
    if (noteRef.current) {
      noteRef.current.visible = playing;
      if (playing) {
        const t = clock.getElapsedTime();
        noteRef.current.position.y = 1.45 + Math.sin(t * 3.5) * 0.14;
        noteRef.current.rotation.y = t * 1.4;
      }
    }
  });

  return (
    <group
      position={[CLASSROOM_JUKEBOX_POS.x, 0, CLASSROOM_JUKEBOX_POS.z]}
      rotation={[0, Math.PI / 2, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
    >
      {/* Tủ gỗ chân thon Japandi */}
      <mesh position={[0, 0.52, 0]} castShadow>
        <boxGeometry args={[1.25, 0.65, 0.72]} />
        <meshStandardMaterial color="#D5B594" roughness={0.5} />
      </mesh>
      {[-0.5, 0.5].map((lx, i) => (
        <mesh key={i} position={[lx, 0.12, 0]}>
          <cylinderGeometry args={[0.04, 0.03, 0.28, 8]} />
          <meshStandardMaterial color="#8C6A4A" />
        </mesh>
      ))}
      {/* Mặt loa xanh xô thơm */}
      <mesh position={[0, 0.52, 0.37]}>
        <boxGeometry args={[1.05, 0.45, 0.03]} />
        <meshStandardMaterial color="#8DA38E" roughness={0.7} />
      </mesh>
      {/* Mâm đĩa than */}
      <mesh position={[0, 0.89, 0]}>
        <boxGeometry args={[1.1, 0.09, 0.64]} />
        <meshStandardMaterial color="#FAF7F0" roughness={0.35} />
      </mesh>
      <mesh ref={discRef} position={[-0.12, 0.95, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.02, 24]} />
        <meshStandardMaterial color="#1E293B" roughness={0.2} metalness={0.3} />
      </mesh>
      <mesh position={[-0.12, 0.965, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.02, 16]} />
        <meshStandardMaterial color="#E07A5F" />
      </mesh>
      {/* Vòng nhạc sáng bay lơ lửng khi nhạc đang bật */}
      <group ref={noteRef} position={[0, 1.45, 0]} visible={false}>
        <mesh>
          <torusGeometry args={[0.28, 0.03, 8, 20]} />
          <meshStandardMaterial
            color="#2A9D8F"
            emissive="#34D399"
            emissiveIntensity={1.1}
          />
        </mesh>
      </group>
    </group>
  );
}

/** ☁️ Đám mây 3D bồng bềnh trôi dịu nhẹ quanh đảo nổi. */
export function FloatingClouds3D() {
  const groupRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.position.x = Math.sin(clock.getElapsedTime() * 0.12) * 3.5;
  });

  const clouds: [number, number, number, number][] = [
    [-19, 6.5, -13, 1.2],
    [19, 7.8, -11, 1.1],
    [-18, 5.2, 8, 0.95],
    [20, 6.0, 9, 1.05],
  ];

  return (
    <group ref={groupRef}>
      {clouds.map(([cx, cy, cz, sc], idx) => (
        <group key={idx} position={[cx, cy, cz]} scale={sc}>
          <mesh>
            <sphereGeometry args={[1.35, 14, 12]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.9} transparent opacity={0.86} />
          </mesh>
          <mesh position={[-1.1, -0.2, 0.1]}>
            <sphereGeometry args={[0.95, 12, 10]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.9} transparent opacity={0.86} />
          </mesh>
          <mesh position={[1.15, -0.15, -0.1]}>
            <sphereGeometry args={[1.05, 12, 10]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.9} transparent opacity={0.86} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** 🏮 Đèn lồng giấy Washi ấm áp treo trang trí phong cách Japandi. */
export function WashiLanternLights() {
  return (
    <group>
      {[-5.6, 5.6].map((lx, idx) => (
        <group key={idx} position={[lx, 5.2, -5.8]}>
          <mesh position={[0, 0.55, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 1.0, 6]} />
            <meshStandardMaterial color="#475569" />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.42, 16, 14]} />
            <meshStandardMaterial
              color="#FFF8E7"
              emissive="#FDE68A"
              emissiveIntensity={0.75}
              roughness={0.8}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
