"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

import {
  ARCADE_MACHINES,
  type ArcadeMachineId,
  type ArcadeMachineMeta,
} from "@/lib/classroom3d/arcade-machines";

import { SpritePillLabel } from "./sprite-label-3d";

export const ARCADE_HALL_OF_FAME_POS = { x: 0, y: 0, z: -8.6 } as const;

// --- 1. BUỒNG LÁI ĐUA XE TURBO 3D ---
function RacingPod3D({
  machine,
  shadowsEnabled,
  onSelect,
}: {
  machine: ArcadeMachineMeta;
  shadowsEnabled: boolean;
  onSelect: () => void;
}) {
  return (
    <group
      position={[machine.pos.x, 0, machine.pos.z]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Đế sàn buồng lái */}
      <mesh position={[0, 0.1, 0.2]} castShadow={shadowsEnabled} receiveShadow>
        <boxGeometry args={[1.9, 0.2, 2.5]} />
        <meshStandardMaterial color="#1E293B" metalness={0.45} roughness={0.35} />
      </mesh>
      {/* Thân mũi xe đỏ thể thao */}
      <mesh position={[0, 0.58, -0.48]} castShadow={shadowsEnabled}>
        <boxGeometry args={[1.62, 0.78, 1.15]} />
        <meshStandardMaterial color="#DC2626" roughness={0.32} metalness={0.35} />
      </mesh>
      {/* Màn hình cong Triple-Screen phát sáng */}
      <mesh position={[0, 1.38, -0.78]}>
        <boxGeometry args={[2.05, 0.92, 0.14]} />
        <meshStandardMaterial color="#0F172A" metalness={0.4} roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.38, -0.7]}>
        <planeGeometry args={[1.9, 0.76]} />
        <meshStandardMaterial
          color="#0EA5E9"
          emissive="#EF4444"
          emissiveIntensity={0.45}
        />
      </mesh>
      {/* Trục vô-lăng & Vô-lăng đua */}
      <mesh position={[0, 0.96, -0.05]} rotation={[0.45, 0, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.45, 10]} />
        <meshStandardMaterial color="#475569" metalness={0.6} />
      </mesh>
      <mesh position={[0, 1.06, 0.12]} rotation={[0.35, 0, 0]}>
        <torusGeometry args={[0.22, 0.04, 10, 20]} />
        <meshStandardMaterial color="#0F172A" roughness={0.4} />
      </mesh>
      {/* Ghế Bucket Seat thể thao */}
      <mesh position={[0, 0.42, 0.92]} castShadow={shadowsEnabled}>
        <boxGeometry args={[0.88, 0.35, 0.82]} />
        <meshStandardMaterial color="#B91C1C" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.96, 1.25]} castShadow={shadowsEnabled}>
        <boxGeometry args={[0.84, 0.95, 0.2]} />
        <meshStandardMaterial color="#991B1B" roughness={0.55} />
      </mesh>
      <SpritePillLabel
        position={[0, 2.38, -0.3]}
        text={`${machine.emoji} ${machine.shortName}`}
        subtext="[E] / Click Đua ngay"
        borderHex={machine.accentHex}
      />
    </group>
  );
}

// --- 2. MÁY GẮP THÚ GACHA LỒNG KÍNH 3D ---
function ClawMachine3D({
  machine,
  shadowsEnabled,
  onSelect,
}: {
  machine: ArcadeMachineMeta;
  shadowsEnabled: boolean;
  onSelect: () => void;
}) {
  const clawRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (clawRef.current) {
      clawRef.current.position.x = Math.sin(t * 1.4) * 0.42;
      clawRef.current.rotation.z = Math.cos(t * 1.4) * 0.08;
    }
  });

  const ballColors = ["#FACC15", "#38BDF8", "#FB923C", "#4ADE80", "#F472B6", "#34D399"];

  return (
    <group
      position={[machine.pos.x, 0, machine.pos.z]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Thân dưới máy gắp hồng san hô */}
      <mesh position={[0, 0.55, 0]} castShadow={shadowsEnabled}>
        <boxGeometry args={[1.65, 1.1, 1.45]} />
        <meshStandardMaterial color="#DB2777" roughness={0.42} />
      </mesh>
      {/* Bàn cần gạt joystick */}
      <mesh position={[0, 1.12, 0.72]}>
        <boxGeometry args={[1.45, 0.14, 0.36]} />
        <meshStandardMaterial color="#FCE7F3" roughness={0.35} />
      </mesh>
      <mesh position={[-0.28, 1.28, 0.74]}>
        <sphereGeometry args={[0.08, 10, 10]} />
        <meshStandardMaterial color="#FACC15" />
      </mesh>
      {/* Lồng kính trong suốt */}
      <mesh position={[0, 1.82, 0]}>
        <boxGeometry args={[1.56, 1.42, 1.36]} />
        <meshStandardMaterial
          color="#BAE6FD"
          transparent
          opacity={0.28}
          roughness={0.1}
        />
      </mesh>
      {/* Nóc đèn LED Gacha */}
      <mesh position={[0, 2.66, 0]} castShadow={shadowsEnabled}>
        <boxGeometry args={[1.72, 0.3, 1.52]} />
        <meshStandardMaterial
          color="#F472B6"
          emissive="#EC4899"
          emissiveIntensity={0.45}
        />
      </mesh>
      {/* Càng gắp đung đưa bên trong */}
      <group ref={clawRef} position={[0, 2.38, 0]}>
        <mesh position={[0, -0.25, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.5, 8]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.7} />
        </mesh>
        <mesh position={[0, -0.52, 0]}>
          <torusGeometry args={[0.14, 0.03, 8, 12, Math.PI]} />
          <meshStandardMaterial color="#FACC15" metalness={0.5} />
        </mesh>
      </group>
      {/* 6 Quả cầu thú bông rực rỡ trong tủ kính */}
      {ballColors.map((col, idx) => (
        <mesh
          key={idx}
          position={[
            -0.45 + (idx % 3) * 0.45,
            1.28 + Math.floor(idx / 3) * 0.24,
            -0.2 + (idx % 2) * 0.38,
          ]}
        >
          <sphereGeometry args={[0.19, 12, 12]} />
          <meshStandardMaterial color={col} roughness={0.35} />
        </mesh>
      ))}
      <SpritePillLabel
        position={[0, 3.28, 0]}
        text={`${machine.emoji} ${machine.shortName}`}
        subtext="[E] / Click Gắp thú"
        borderHex={machine.accentHex}
      />
    </group>
  );
}

// --- 3. SÀN NHẢY RHYTHM DDR 4 MŨI TÊN PHÁT SÁNG 3D ---
function DanceStage3D({
  machine,
  shadowsEnabled,
  onSelect,
}: {
  machine: ArcadeMachineMeta;
  shadowsEnabled: boolean;
  onSelect: () => void;
}) {
  const padRefs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    padRefs.current.forEach((m, i) => {
      if (!m) return;
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.45 + Math.max(0, Math.sin(t * 4.5 + i * 1.4)) * 0.9;
    });
  });

  const pads: [number, number, string][] = [
    [-0.52, 0.85, "#F43F5E"],
    [0, 1.32, "#38BDF8"],
    [0, 0.38, "#10B981"],
    [0.52, 0.85, "#F59E0B"],
  ];

  return (
    <group
      position={[machine.pos.x, 0, machine.pos.z]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Màn hình & 2 Cột Loa Bass phía trước */}
      <mesh position={[0, 1.45, -0.68]} castShadow={shadowsEnabled}>
        <boxGeometry args={[2.1, 2.5, 0.45]} />
        <meshStandardMaterial color="#162436" roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.72, -0.44]}>
        <planeGeometry args={[1.65, 1.05]} />
        <meshStandardMaterial
          color="#06B6D4"
          emissive="#0891B2"
          emissiveIntensity={0.7}
        />
      </mesh>
      {[-0.82, 0.82].map((sx) => (
        <mesh key={sx} position={[sx, 0.8, -0.43]}>
          <cylinderGeometry args={[0.2, 0.2, 0.08, 16]} />
          <meshStandardMaterial color="#F43F5E" emissive="#F43F5E" emissiveIntensity={0.5} />
        </mesh>
      ))}
      {/* Sàn nhảy 4 ô mũi tên phát sáng */}
      <mesh position={[0, 0.08, 0.85]} receiveShadow>
        <boxGeometry args={[1.95, 0.16, 1.85]} />
        <meshStandardMaterial color="#1E293B" metalness={0.5} roughness={0.35} />
      </mesh>
      {pads.map(([px, pz, col], idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            padRefs.current[idx] = el;
          }}
          position={[px, 0.175, pz]}
        >
          <boxGeometry args={[0.46, 0.04, 0.46]} />
          <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.7} />
        </mesh>
      ))}
      {/* Tay vịn inox sau lưng sàn nhảy */}
      <mesh position={[0, 0.58, 1.72]}>
        <boxGeometry args={[1.4, 0.08, 0.08]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.7} roughness={0.25} />
      </mesh>
      <SpritePillLabel
        position={[0, 3.12, -0.3]}
        text={`${machine.emoji} ${machine.shortName}`}
        subtext="[E] / Click Nhảy ngay"
        borderHex={machine.accentHex}
      />
    </group>
  );
}

// --- 4. MÁY NÉM BÓNG RỔ ARCADE 3D ---
function BasketballCage3D({
  machine,
  shadowsEnabled,
  onSelect,
}: {
  machine: ArcadeMachineMeta;
  shadowsEnabled: boolean;
  onSelect: () => void;
}) {
  return (
    <group
      position={[machine.pos.x, 0, machine.pos.z]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Thân máng trượt bóng */}
      <mesh position={[0, 0.45, 0.15]} castShadow={shadowsEnabled}>
        <boxGeometry args={[1.85, 0.9, 2.2]} />
        <meshStandardMaterial color="#273444" roughness={0.5} />
      </mesh>
      {/* Bảng rổ cao + Vành rổ cam */}
      <mesh position={[0, 1.85, -0.88]} castShadow={shadowsEnabled}>
        <boxGeometry args={[1.85, 1.9, 0.16]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
      </mesh>
      <mesh position={[0, 2.0, -0.78]}>
        <planeGeometry args={[0.72, 0.54]} />
        <meshBasicMaterial color="#EA580C" />
      </mesh>
      <mesh position={[0, 1.74, -0.48]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.28, 0.035, 10, 20]} />
        <meshStandardMaterial color="#F97316" emissive="#EA580C" emissiveIntensity={0.4} />
      </mesh>
      {/* 4 Quả bóng rổ 3D nằm sẵn ở khay */}
      {[-0.54, -0.18, 0.18, 0.54].map((bx, i) => (
        <mesh key={i} position={[bx, 1.02, 0.95]}>
          <sphereGeometry args={[0.16, 12, 12]} />
          <meshStandardMaterial color="#F97316" roughness={0.55} />
        </mesh>
      ))}
      <SpritePillLabel
        position={[0, 3.22, -0.4]}
        text={`${machine.emoji} ${machine.shortName}`}
        subtext="[E] / Click Ném bóng"
        borderHex={machine.accentHex}
      />
    </group>
  );
}

// --- 5. BÀN AIR HOCKEY PHẢN QUANG 3D ---
function AirHockeyTable3D({
  machine,
  shadowsEnabled,
  onSelect,
}: {
  machine: ArcadeMachineMeta;
  shadowsEnabled: boolean;
  onSelect: () => void;
}) {
  const puckRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (puckRef.current) {
      puckRef.current.position.z = Math.sin(t * 3.2) * 0.72;
      puckRef.current.position.x = Math.cos(t * 2.1) * 0.35;
    }
  });

  return (
    <group
      position={[machine.pos.x, 0, machine.pos.z]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Thân bàn khúc côn cầu */}
      <mesh position={[0, 0.45, 0]} castShadow={shadowsEnabled}>
        <boxGeometry args={[1.85, 0.9, 2.7]} />
        <meshStandardMaterial color="#1E293B" metalness={0.35} roughness={0.4} />
      </mesh>
      {/* Mặt sân băng xanh phát sáng */}
      <mesh position={[0, 0.92, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.65, 2.48]} />
        <meshStandardMaterial
          color="#E0F2FE"
          emissive="#38BDF8"
          emissiveIntensity={0.35}
          roughness={0.2}
        />
      </mesh>
      {/* Cổng tỉ số điện tử bắc ngang giữa bàn */}
      <mesh position={[0, 1.38, 0]}>
        <boxGeometry args={[1.9, 0.22, 0.16]} />
        <meshStandardMaterial color="#0EA5E9" emissive="#0284C7" emissiveIntensity={0.6} />
      </mesh>
      {[-0.9, 0.9].map((px) => (
        <mesh key={px} position={[px, 1.12, 0]}>
          <boxGeometry args={[0.08, 0.45, 0.12]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
      ))}
      {/* 2 Tay đỡ & Đĩa Puck trượt qua lại */}
      <mesh position={[0, 0.97, 0.95]}>
        <cylinderGeometry args={[0.15, 0.16, 0.08, 14]} />
        <meshStandardMaterial color="#10B981" />
      </mesh>
      <mesh position={[0, 0.97, -0.95]}>
        <cylinderGeometry args={[0.15, 0.16, 0.08, 14]} />
        <meshStandardMaterial color="#F43F5E" />
      </mesh>
      <mesh ref={puckRef} position={[0, 0.96, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.05, 14]} />
        <meshStandardMaterial color="#FACC15" emissive="#F59E0B" emissiveIntensity={0.5} />
      </mesh>
      <SpritePillLabel
        position={[0, 2.15, 0]}
        text={`${machine.emoji} ${machine.shortName}`}
        subtext="[E] / Click Đấu AI"
        borderHex={machine.accentHex}
      />
    </group>
  );
}

// --- 6. THÙNG MÁY ARCADE CỔ ĐIỂN (DÒ MÌN · THỦ THÀNH · PAC-CODER) ---
function UprightArcadeCabinet3D({
  machine,
  shadowsEnabled,
  onSelect,
}: {
  machine: ArcadeMachineMeta;
  shadowsEnabled: boolean;
  onSelect: () => void;
}) {
  return (
    <group
      position={[machine.pos.x, 0, machine.pos.z]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Thân thùng máy Arcade */}
      <mesh position={[0, 1.15, 0]} castShadow={shadowsEnabled}>
        <boxGeometry args={[1.42, 2.3, 1.25]} />
        <meshStandardMaterial color="#1E293B" roughness={0.42} />
      </mesh>
      {/* Hộp đèn Marquee trên đỉnh */}
      <mesh position={[0, 2.16, 0.45]}>
        <boxGeometry args={[1.34, 0.34, 0.42]} />
        <meshStandardMaterial
          color={machine.accentHex}
          emissive={machine.accentHex}
          emissiveIntensity={0.75}
        />
      </mesh>
      {/* Màn hình CRT nghiêng phát sáng */}
      <mesh position={[0, 1.52, 0.56]} rotation={[-0.22, 0, 0]}>
        <planeGeometry args={[1.14, 0.86]} />
        <meshStandardMaterial
          color={machine.secondaryHex}
          emissive={machine.accentHex}
          emissiveIntensity={0.55}
        />
      </mesh>
      {/* Bàn phím Joystick & 4 nút bấm Arcade */}
      <mesh position={[0, 1.02, 0.68]} rotation={[0.2, 0, 0]}>
        <boxGeometry args={[1.34, 0.14, 0.48]} />
        <meshStandardMaterial color="#334155" roughness={0.4} />
      </mesh>
      <mesh position={[-0.32, 1.16, 0.72]}>
        <sphereGeometry args={[0.07, 10, 10]} />
        <meshStandardMaterial color="#EF4444" />
      </mesh>
      {[0.08, 0.24, 0.4].map((bx, i) => (
        <mesh key={i} position={[bx, 1.11, 0.72]}>
          <cylinderGeometry args={[0.045, 0.045, 0.04, 10]} />
          <meshStandardMaterial
            color={i === 0 ? "#FACC15" : i === 1 ? "#38BDF8" : "#4ADE80"}
          />
        </mesh>
      ))}
      {/* Ghế đẩu ngồi chơi trước thùng máy */}
      <mesh position={[0, 0.44, 1.38]} castShadow={shadowsEnabled}>
        <cylinderGeometry args={[0.32, 0.28, 0.08, 14]} />
        <meshStandardMaterial color={machine.accentHex} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.22, 1.38]}>
        <cylinderGeometry args={[0.06, 0.18, 0.42, 10]} />
        <meshStandardMaterial color="#64748B" metalness={0.6} />
      </mesh>
      <SpritePillLabel
        position={[0, 2.76, 0.2]}
        text={`${machine.emoji} ${machine.shortName}`}
        subtext="[E] / Click Chơi ngay"
        borderHex={machine.accentHex}
      />
    </group>
  );
}

// --- ĐÀI TƯỞNG NIỆM BẢNG VÀNG KỶ LỤC & KHO 24 GAME ---
function ArcadeHallOfFame3D({
  topChampionLabel,
  onOpen,
}: {
  topChampionLabel?: string | null;
  onOpen: () => void;
}) {
  const crownRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (crownRef.current) {
      crownRef.current.rotation.y = t * 0.9;
      crownRef.current.position.y = 2.6 + Math.sin(t * 2.2) * 0.1;
    }
  });

  return (
    <group
      position={[ARCADE_HALL_OF_FAME_POS.x, 0, ARCADE_HALL_OF_FAME_POS.z]}
      onClick={(e) => {
        e.stopPropagation();
        onOpen();
      }}
    >
      <mesh position={[0, 0.45, 0]} castShadow>
        <cylinderGeometry args={[1.45, 1.65, 0.9, 8]} />
        <meshStandardMaterial color="#1E293B" metalness={0.45} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.94, 0]}>
        <cylinderGeometry args={[1.3, 1.3, 0.08, 8]} />
        <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.65} />
      </mesh>
      <mesh ref={crownRef} position={[0, 2.6, 0]}>
        <octahedronGeometry args={[0.62, 0]} />
        <meshStandardMaterial
          color="#FDE047"
          emissive="#F59E0B"
          emissiveIntensity={0.75}
          metalness={0.5}
          roughness={0.2}
        />
      </mesh>
      <SpritePillLabel
        position={[0, 3.65, 0]}
        text="🏆 Bảng Vàng 24 Game"
        subtext={topChampionLabel ?? "[E] / Click Xem Kỷ lục"}
        borderHex="#F59E0B"
        scaleX={2.9}
      />
    </group>
  );
}

// ======================= PHÒNG GAME ARCADE & ESPORTS TỔNG =======================
export function ArcadeRoom3D({
  width,
  shadowsEnabled,
  topChampionLabel,
  onSelectArcadeMachine,
  onOpenHallOfFame,
}: {
  width: number;
  shadowsEnabled: boolean;
  topChampionLabel?: string | null;
  onSelectArcadeMachine: (machineId: ArcadeMachineId) => void;
  onOpenHallOfFame: () => void;
}) {
  return (
    <group>
      {/* Tường hậu Cyber-Teal dịu mắt + Dải LED Vàng-Cyan */}
      <mesh position={[0, 3.1, -10.35]} receiveShadow>
        <boxGeometry args={[width + 0.4, 6.2, 0.4]} />
        <meshStandardMaterial color="#132638" roughness={0.5} />
      </mesh>
      <mesh position={[0, 5.75, -10.1]}>
        <boxGeometry args={[width - 1.2, 0.12, 0.14]} />
        <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={0.9} />
      </mesh>
      <mesh position={[0, 3.2, -10.12]}>
        <boxGeometry args={[10.8, 2.2, 0.12]} />
        <meshStandardMaterial color="#0F172A" roughness={0.35} />
      </mesh>

      {/* Đường băng ánh sáng dọc hành lang trung tâm Phòng Game */}
      <mesh position={[0, 0.02, -0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.8, 16.5]} />
        <meshStandardMaterial color="#16354D" roughness={0.65} />
      </mesh>
      {[-1.42, 1.42].map((lx) => (
        <mesh key={lx} position={[lx, 0.026, -0.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.1, 16.5]} />
          <meshBasicMaterial color="#2DD4BF" />
        </mesh>
      ))}

      {/* Đài Bảng Vàng Kỷ Lục & Kho 24 Game */}
      <ArcadeHallOfFame3D
        topChampionLabel={topChampionLabel}
        onOpen={onOpenHallOfFame}
      />

      {/* 8 Máy Thùng & Buồng Lái Chuyên Biệt */}
      {ARCADE_MACHINES.map((m) => {
        const handleSelect = () => onSelectArcadeMachine(m.id);
        if (m.cabinetKind === "racing_pod") {
          return (
            <RacingPod3D
              key={m.id}
              machine={m}
              shadowsEnabled={shadowsEnabled}
              onSelect={handleSelect}
            />
          );
        }
        if (m.cabinetKind === "claw_glass") {
          return (
            <ClawMachine3D
              key={m.id}
              machine={m}
              shadowsEnabled={shadowsEnabled}
              onSelect={handleSelect}
            />
          );
        }
        if (m.cabinetKind === "dance_stage") {
          return (
            <DanceStage3D
              key={m.id}
              machine={m}
              shadowsEnabled={shadowsEnabled}
              onSelect={handleSelect}
            />
          );
        }
        if (m.cabinetKind === "basketball_cage") {
          return (
            <BasketballCage3D
              key={m.id}
              machine={m}
              shadowsEnabled={shadowsEnabled}
              onSelect={handleSelect}
            />
          );
        }
        if (m.cabinetKind === "hockey_table") {
          return (
            <AirHockeyTable3D
              key={m.id}
              machine={m}
              shadowsEnabled={shadowsEnabled}
              onSelect={handleSelect}
            />
          );
        }
        return (
          <UprightArcadeCabinet3D
            key={m.id}
            machine={m}
            shadowsEnabled={shadowsEnabled}
            onSelect={handleSelect}
          />
        );
      })}
    </group>
  );
}
