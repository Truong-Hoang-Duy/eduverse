"use client";

import { useFrame } from "@react-three/fiber";
import { memo, useRef } from "react";
import * as THREE from "three";

import type { CityFleetCraftId } from "@/lib/classroom3d/city-fleet";

export interface FleetCraftMesh3DProps {
  craftId: CityFleetCraftId;
  shirtColor?: string;
  showWake?: boolean;
}

/** Vệt sóng bọt trắng chữ V rẽ nước phía sau đuôi tàu thủy khi lướt trên biển. */
function SeaWakeFoam3D({ width = 1.0, zBack = -1.6 }: { width?: number; zBack?: number }) {
  return (
    <group position={[0, 0.04, zBack]}>
      <mesh position={[-0.45 * width, 0, -0.8]} rotation={[-Math.PI / 2, 0, -0.24]}>
        <planeGeometry args={[0.36 * width, 2.5]} />
        <meshBasicMaterial
          color="#FFFFFF"
          transparent
          opacity={0.62}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0.45 * width, 0, -0.8]} rotation={[-Math.PI / 2, 0, 0.24]}>
        <planeGeometry args={[0.36 * width, 2.5]} />
        <meshBasicMaterial
          color="#FFFFFF"
          transparent
          opacity={0.62}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/**
 * 🛥️🚆🚁 BỘ MÔ HÌNH 3D ĐA PHƯƠNG TIỆN ("LÁI TÀU ĐỦ THỨ"):
 * Mô tô nước Jet-Ski, Ca nô cao tốc, Thuyền buồm, Du thuyền 2 tầng,
 * Đầu Tàu Điện Express, Trực thăng SkyCopter (cánh quạt quay 60 FPS), Đĩa bay UFO & Xe đua F1!
 */
export const FleetCraftMesh3D = memo(function FleetCraftMesh3D({
  craftId,
  shirtColor = "#EF4444",
  showWake = true,
}: FleetCraftMesh3DProps) {
  const mainRotorRef = useRef<THREE.Group>(null);
  const tailRotorRef = useRef<THREE.Mesh>(null);
  const ufoRingRef = useRef<THREE.Mesh>(null);

  useFrame((_, dt) => {
    if (mainRotorRef.current) {
      mainRotorRef.current.rotation.y += dt * 22;
    }
    if (tailRotorRef.current) {
      tailRotorRef.current.rotation.x += dt * 26;
    }
    if (ufoRingRef.current) {
      ufoRingRef.current.rotation.z += dt * 4.5;
    }
  });

  switch (craftId) {
    case "jet_ski":
      return (
        <group>
          <mesh position={[0, 0.2, 0.1]} castShadow>
            <boxGeometry args={[0.78, 0.26, 2.05]} />
            <meshStandardMaterial color="#06B6D4" roughness={0.22} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.34, 0.45]} rotation={[-0.22, 0, 0]}>
            <boxGeometry args={[0.56, 0.22, 0.85]} />
            <meshStandardMaterial color="#FACC15" roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.72, 0.48]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.035, 0.035, 0.66, 8]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          {showWake && <SeaWakeFoam3D width={0.85} zBack={-1.05} />}
        </group>
      );

    case "speedboat":
      return (
        <group>
          {/* Thân Ca Nô Cao Tốc Mũi Nhọn */}
          <mesh position={[0, 0.28, 0]} castShadow>
            <boxGeometry args={[1.56, 0.42, 3.1]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.18} metalness={0.25} />
          </mesh>
          <mesh position={[0, 0.32, 1.85]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.78, 0.9, 4]} />
            <meshStandardMaterial color="#0284C7" roughness={0.22} />
          </mesh>
          {/* Sọc xanh thể thao hai bên mạn tàu */}
          <mesh position={[0, 0.3, 0]}>
            <boxGeometry args={[1.6, 0.12, 2.95]} />
            <meshStandardMaterial color="#0EA5E9" roughness={0.25} />
          </mesh>
          {/* Kính chắn gió buồng lái */}
          <mesh position={[0, 0.62, 0.55]} rotation={[-0.48, 0, 0]}>
            <boxGeometry args={[1.34, 0.44, 0.06]} />
            <meshStandardMaterial
              color="#38BDF8"
              transparent
              opacity={0.55}
              roughness={0.1}
            />
          </mesh>
          {/* 2 Động cơ thủy lực phía đuôi */}
          {[-0.38, 0.38].map((ox) => (
            <mesh key={ox} position={[ox, 0.3, -1.62]}>
              <boxGeometry args={[0.26, 0.44, 0.32]} />
              <meshStandardMaterial color="#1E293B" metalness={0.6} />
            </mesh>
          ))}
          {showWake && <SeaWakeFoam3D width={1.25} zBack={-1.75} />}
        </group>
      );

    case "sailboat":
      return (
        <group>
          {/* Thân Thuyền Gỗ Mahogany */}
          <mesh position={[0, 0.28, 0]} castShadow>
            <boxGeometry args={[1.48, 0.4, 3.25]} />
            <meshStandardMaterial color="#9A5B32" roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[1.54, 0.08, 3.3]} />
            <meshStandardMaterial color="#FEF3C7" roughness={0.4} />
          </mesh>
          {/* Cột buồm cao & Cánh buồm trắng viền vàng căng gió */}
          <mesh position={[0, 2.05, 0.25]}>
            <cylinderGeometry args={[0.055, 0.07, 3.5, 10]} />
            <meshStandardMaterial color="#78350F" />
          </mesh>
          <mesh position={[0, 2.25, -0.35]} rotation={[0, Math.PI / 2, 0]}>
            <coneGeometry args={[1.25, 2.45, 3]} />
            <meshStandardMaterial color="#FFFBEB" roughness={0.5} />
          </mesh>
          {showWake && <SeaWakeFoam3D width={1.0} zBack={-1.7} />}
        </group>
      );

    case "luxury_yacht":
      return (
        <group>
          {/* Thân Du Thuyền Hoàng Gia 2 Tầng Sang Trọng */}
          <mesh position={[0, 0.38, 0]} castShadow>
            <boxGeometry args={[2.15, 0.62, 4.65]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.16} metalness={0.28} />
          </mesh>
          <mesh position={[0, 0.36, 0]}>
            <boxGeometry args={[2.2, 0.12, 4.5]} />
            <meshStandardMaterial color="#0EA5E9" emissive="#0284C7" emissiveIntensity={0.5} />
          </mesh>
          {/* Tầng Cabin Kính Đen Toàn Cảnh */}
          <mesh position={[0, 0.88, -0.15]} castShadow>
            <boxGeometry args={[1.72, 0.52, 2.45]} />
            <meshStandardMaterial color="#0F172A" roughness={0.12} metalness={0.82} />
          </mesh>
          {/* Tầng Thượng Flybridge + Vòm Radar */}
          <mesh position={[0, 1.18, -0.2]}>
            <boxGeometry args={[1.78, 0.1, 2.15]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.25} />
          </mesh>
          <mesh position={[0, 1.55, -0.95]}>
            <boxGeometry args={[1.55, 0.65, 0.22]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.35} />
          </mesh>
          {showWake && <SeaWakeFoam3D width={1.65} zBack={-2.45} />}
        </group>
      );

    case "metro_train":
      return (
        <group>
          {/* Đầu Tàu Điện Cao Tốc CodeLuma Express */}
          <mesh position={[0, 0.58, -0.15]} castShadow>
            <boxGeometry args={[1.68, 0.96, 3.85]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.22} metalness={0.35} />
          </mesh>
          {/* Sọc Ngọc Lục Bảo & Kính Lái Bullet Nose */}
          <mesh position={[0, 0.48, -0.1]}>
            <boxGeometry args={[1.72, 0.22, 3.88]} />
            <meshStandardMaterial color="#10B981" emissive="#059669" emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[0, 0.76, 1.8]} rotation={[-0.38, 0, 0]}>
            <boxGeometry args={[1.48, 0.48, 0.12]} />
            <meshStandardMaterial color="#0F172A" roughness={0.12} metalness={0.8} />
          </mesh>
          {/* Cặp Đèn Pha LED Tàu Điện + Cần Tiếp Điện Pantograph trên nóc */}
          {[-0.52, 0.52].map((lx) => (
            <mesh key={lx} position={[lx, 0.42, 1.8]}>
              <sphereGeometry args={[0.11, 10, 10]} />
              <meshStandardMaterial
                color="#FEF08A"
                emissive="#FACC15"
                emissiveIntensity={1.6}
              />
            </mesh>
          ))}
          <mesh position={[0, 1.22, -0.6]}>
            <boxGeometry args={[0.85, 0.28, 0.95]} />
            <meshStandardMaterial color="#475569" metalness={0.7} />
          </mesh>
        </group>
      );

    case "mini_copter":
      return (
        <group>
          {/* Khoang Kính Tròn Trực Thăng Mini SkyCopter */}
          <mesh position={[0, 0.58, 0.15]} castShadow>
            <sphereGeometry args={[0.78, 18, 14]} />
            <meshStandardMaterial color={shirtColor} roughness={0.22} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.66, 0.42]}>
            <sphereGeometry args={[0.62, 16, 12]} />
            <meshStandardMaterial
              color="#7DD3FC"
              transparent
              opacity={0.48}
              roughness={0.08}
            />
          </mesh>
          {/* Đuôi Trực Thăng & Cánh Quạt Đuôi */}
          <mesh position={[0, 0.64, -1.25]}>
            <boxGeometry args={[0.24, 0.24, 1.65]} />
            <meshStandardMaterial color="#1E293B" metalness={0.45} />
          </mesh>
          <mesh ref={tailRotorRef} position={[0.16, 0.68, -2.02]}>
            <boxGeometry args={[0.04, 0.68, 0.1]} />
            <meshStandardMaterial color="#FACC15" />
          </mesh>
          {/* 2 Càng Đáp Skid */}
          {[-0.55, 0.55].map((sx) => (
            <mesh key={sx} position={[sx, 0.06, 0.1]}>
              <boxGeometry args={[0.08, 0.08, 1.85]} />
              <meshStandardMaterial color="#334155" metalness={0.6} />
            </mesh>
          ))}
          {/* Cánh Quạt Chính Đỉnh Đầu Quay Mượt 60 FPS */}
          <mesh position={[0, 1.42, 0.15]}>
            <cylinderGeometry args={[0.06, 0.08, 0.34, 10]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.7} />
          </mesh>
          <group ref={mainRotorRef} position={[0, 1.58, 0.15]}>
            <mesh>
              <boxGeometry args={[3.4, 0.035, 0.22]} />
              <meshStandardMaterial color="#0F172A" metalness={0.5} />
            </mesh>
            <mesh rotation={[0, Math.PI / 2, 0]}>
              <boxGeometry args={[3.4, 0.035, 0.22]} />
              <meshStandardMaterial color="#0F172A" metalness={0.5} />
            </mesh>
          </group>
        </group>
      );

    case "hover_ufo":
      return (
        <group>
          <mesh position={[0, 0.28, 0]} castShadow>
            <cylinderGeometry args={[0.95, 1.25, 0.26, 24]} />
            <meshStandardMaterial color="#312E81" metalness={0.7} roughness={0.2} />
          </mesh>
          <mesh
            ref={ufoRingRef}
            position={[0, 0.26, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <torusGeometry args={[1.22, 0.07, 10, 28]} />
            <meshStandardMaterial
              color="#C084FC"
              emissive="#A855F7"
              emissiveIntensity={1.5}
            />
          </mesh>
          <mesh position={[0, 0.44, 0]}>
            <sphereGeometry args={[0.68, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial
              color="#67E8F9"
              transparent
              opacity={0.38}
              roughness={0.1}
            />
          </mesh>
        </group>
      );

    case "nautilus_sub":
      return (
        <group>
          {/* Khung càng đáp đáy biển đôi */}
          {[-0.68, 0.68].map((sx) => (
            <mesh key={sx} position={[sx, 0.08, 0]}>
              <boxGeometry args={[0.12, 0.1, 2.3]} />
              <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.3} />
            </mesh>
          ))}
          {/* Thân Tàu Ngầm Thám Hiểm Vàng-Đen kiểu Triton / Subnautica */}
          <mesh position={[0, 0.52, -0.35]} rotation={[Math.PI / 2, 0, 0]}>
            <capsuleGeometry args={[0.62, 1.15, 10, 16]} />
            <meshStandardMaterial color="#FACC15" roughness={0.22} metalness={0.38} />
          </mesh>
          {/* Vòm Kính Cầu Toàn Cảnh 360° trong vắt bọc khoang lái */}
          <mesh position={[0, 0.62, 0.35]}>
            <sphereGeometry args={[0.88, 22, 18]} />
            <meshPhysicalMaterial
              color="#67E8F9"
              transparent
              opacity={0.32}
              roughness={0.05}
              clearcoat={1}
              depthWrite={false}
            />
          </mesh>
          {/* Kính tiềm vọng & Tháp chỉ huy nhỏ */}
          <mesh position={[0, 1.32, -0.45]}>
            <cylinderGeometry args={[0.24, 0.3, 0.44, 12]} />
            <meshStandardMaterial color="#F59E0B" roughness={0.25} />
          </mesh>
          {/* 2 Đèn Pha Lặn Biển Sâu */}
          {[-0.46, 0.46].map((lx) => (
            <mesh key={lx} position={[lx, 0.36, 1.05]}>
              <sphereGeometry args={[0.13, 10, 10]} />
              <meshStandardMaterial
                color="#FEF08A"
                emissive="#22D3EE"
                emissiveIntensity={1.8}
              />
            </mesh>
          ))}
          {/* Chân vịt đẩy đuôi quay 60 FPS */}
          <mesh
            ref={tailRotorRef}
            position={[0, 0.52, -1.35]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <boxGeometry args={[0.08, 0.65, 0.14]} />
            <meshStandardMaterial color="#22D3EE" emissive="#06B6D4" emissiveIntensity={0.8} />
          </mesh>
        </group>
      );

    case "f1_kart":
    default:
      return (
        <group>
          {/* Thân Xe Đua Công Thức F1 Khí Động Học */}
          <mesh position={[0, 0.24, 0]} castShadow>
            <boxGeometry args={[0.92, 0.26, 2.55]} />
            <meshStandardMaterial color="#EAB308" roughness={0.22} metalness={0.42} />
          </mesh>
          {/* Cánh Gió Trước & Cánh Gió Đuôi F1 */}
          <mesh position={[0, 0.16, 1.38]}>
            <boxGeometry args={[1.46, 0.07, 0.34]} />
            <meshStandardMaterial color="#0F172A" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.62, -1.24]}>
            <boxGeometry args={[1.42, 0.08, 0.38]} />
            <meshStandardMaterial color="#EF4444" roughness={0.28} />
          </mesh>
          {[
            [-0.72, 0.2, 0.92],
            [0.72, 0.2, 0.92],
            [-0.75, 0.22, -0.88],
            [0.75, 0.22, -0.88],
          ].map(([wx, wy, wz], wi) => (
            <mesh key={wi} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.23, 0.23, 0.26, 14]} />
              <meshStandardMaterial color="#090D16" roughness={0.65} />
            </mesh>
          ))}
        </group>
      );
  }
});
