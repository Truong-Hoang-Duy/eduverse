"use client";

import { useFrame } from "@react-three/fiber";
import { memo, type MutableRefObject, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import {
  FISHING_RODS_20,
  HARBOR_TACKLE_SHOP_POS,
} from "@/lib/classroom3d/ocean-angler";

import { SpritePillLabel } from "./sprite-label-3d";

/**
 * Mô hình Cần Câu 3D chi tiết gắn trực tiếp vào bàn tay phải của nhân vật (`Avatar3D`):
 * Tự động biến đổi chất liệu, máy cuốn dây, khoen dẫn và hào quang phát sáng theo đúng Bậc Cần (1..20).
 */
export const FishingRodHandMesh3D = memo(function FishingRodHandMesh3D({
  rodTier,
}: {
  rodTier: number;
}) {
  const rod =
    FISHING_RODS_20[Math.max(0, Math.min(FISHING_RODS_20.length - 1, rodTier - 1))] ??
    FISHING_RODS_20[0];

  const isWood = rod.visualKind === "fishing_rod_wood";
  const isCarbon = rod.visualKind === "fishing_rod_carbon";
  const isNeon = rod.visualKind === "fishing_rod_neon";
  const isMythic = rod.visualKind === "fishing_rod_mythic";

  const shaftColor = isWood
    ? rod.tier === 1
      ? "#A16207"
      : "#78350F"
    : isCarbon
      ? "#1E293B"
      : isMythic
        ? "#FACC15"
        : rod.accentHex;

  const emissiveIntensity = isMythic ? 0.85 : isNeon ? 0.55 : 0.12;

  return (
    <group position={[0, -0.36, 0.14]} rotation={[1.08, 0, -0.06]}>
      {/* Tay cầm báng bần / mút chống trượt */}
      <mesh position={[0, 0.06, 0]} castShadow>
        <cylinderGeometry args={[0.028, 0.032, 0.34, 10]} />
        <meshStandardMaterial
          color={isWood ? "#D97706" : "#0F172A"}
          roughness={0.75}
        />
      </mesh>

      {/* Máy cuốn cước Spinning Reel 3D */}
      <group position={[0, 0.18, 0.055]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.048, 0.048, 0.065, 12]} />
          <meshStandardMaterial
            color={isMythic ? "#FDE047" : "#CBD5E1"}
            metalness={0.78}
            roughness={0.22}
          />
        </mesh>
        <mesh position={[0, 0, 0.032]}>
          <torusGeometry args={[0.038, 0.008, 6, 14]} />
          <meshStandardMaterial
            color={rod.accentHex}
            emissive={rod.accentHex}
            emissiveIntensity={0.45}
          />
        </mesh>
        {/* Tay quay máy câu */}
        <mesh position={[0.05, -0.01, 0]} rotation={[0, 0, 0.4]}>
          <boxGeometry args={[0.045, 0.012, 0.012]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.7} />
        </mesh>
      </group>

      {/* Thân cần câu thuôn dài 1.75m */}
      <mesh position={[0, 1.04, 0]} castShadow>
        <cylinderGeometry args={[0.007, 0.024, 1.72, 10]} />
        <meshStandardMaterial
          color={shaftColor}
          emissive={rod.accentHex}
          emissiveIntensity={emissiveIntensity}
          metalness={isWood ? 0.1 : 0.55}
          roughness={isWood ? 0.65 : 0.25}
        />
      </mesh>

      {/* 4 Khoen dẫn dây cước dọc thân cần */}
      {[0.48, 0.88, 1.28, 1.66].map((gy, idx) => (
        <mesh
          key={gy}
          position={[0, gy, 0.022 - idx * 0.003]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[0.018 - idx * 0.0025, 0.003, 6, 12]} />
          <meshStandardMaterial
            color={isMythic ? "#FEF08A" : "#E2E8F0"}
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>
      ))}

      {/* Đỉnh cần phát sáng (đặc biệt rực rỡ từ Bậc 11 -> Bậc 20) */}
      {(isNeon || isMythic) && (
        <mesh position={[0, 1.9, 0]}>
          <sphereGeometry args={[isMythic ? 0.042 : 0.028, 10, 10]} />
          <meshBasicMaterial color={rod.accentHex} />
        </mesh>
      )}
      {rod.tier >= 18 && (
        <mesh position={[0, 1.88, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.075, 0.009, 6, 18]} />
          <meshBasicMaterial color="#EC4899" />
        </mesh>
      )}
    </group>
  );
});

export interface ActiveFishingCastVisual {
  phase: "waiting" | "bite" | "reeling";
  bobberX: number;
  bobberY: number;
  bobberZ: number;
  rodAccentHex: string;
}

/**
 * Hiển thị trong không gian 3D:
 * 1) Quầy Ngư Cụ & Thu Mua Hải Sản Tươi Bến Cảng (+15% Xu khi bán cá)
 * 2) Dây cước 3D uốn cong từ đầu cần xuống mặt biển + Phao câu nhấp nhô + Sóng nước khi đang quăng cần!
 */
export const OceanFishingCast3D = memo(function OceanFishingCast3D({
  selfPosRef,
  activeCast,
  onOpenShopAtHarbor,
}: {
  selfPosRef: MutableRefObject<{ x: number; y?: number; z: number; yaw?: number }>;
  activeCast: ActiveFishingCastVisual | null;
  onOpenShopAtHarbor?: () => void;
}) {
  const bobberGroupRef = useRef<THREE.Group>(null);
  const rippleRef = useRef<THREE.Mesh>(null);

  const lineObj = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const positions = new Float32Array(21 * 3);
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: "#E0F2FE",
      transparent: true,
      opacity: 0.88,
    });
    const line = new THREE.Line(geom, mat);
    line.frustumCulled = false;
    return line;
  }, []);

  useEffect(() => {
    return () => {
      lineObj.geometry.dispose();
      (lineObj.material as THREE.Material).dispose();
    };
  }, [lineObj]);

  useFrame(({ clock }) => {
    if (!activeCast) return;
    const t = clock.getElapsedTime();
    const self = selfPosRef.current;
    const yaw = self.yaw ?? 0;
    const baseY = self.y ?? 0;

    // Ước lượng tọa độ đầu mũi cần câu phía trước tay phải nhân vật
    const rightX = Math.cos(yaw) * 0.28;
    const rightZ = -Math.sin(yaw) * 0.28;
    const tipX = self.x + rightX + Math.sin(yaw) * 1.55;
    const tipY = baseY + 1.85;
    const tipZ = self.z + rightZ + Math.cos(yaw) * 1.55;

    const isBite = activeCast.phase === "bite" || activeCast.phase === "reeling";
    const bobOffset = isBite
      ? Math.sin(t * 18) * 0.16 - 0.1
      : Math.sin(t * 3.1) * 0.06;
    const bx = activeCast.bobberX + (isBite ? Math.cos(t * 14) * 0.08 : 0);
    const by = activeCast.bobberY + bobOffset;
    const bz = activeCast.bobberZ + (isBite ? Math.sin(t * 15) * 0.08 : 0);

    if (bobberGroupRef.current) {
      bobberGroupRef.current.position.set(bx, by, bz);
    }

    if (rippleRef.current) {
      const pulse = ((t * (isBite ? 2.6 : 0.9)) % 1) * (isBite ? 1.55 : 0.95) + 0.25;
      rippleRef.current.position.set(bx, activeCast.bobberY + 0.02, bz);
      rippleRef.current.scale.set(pulse, pulse, 1);
    }

    // Cập nhật 21 điểm đường cong dây câu 3D mượt mà (0 cấp phát mảng mới mỗi frame)
    const posAttr = lineObj.geometry.getAttribute(
      "position"
    ) as THREE.BufferAttribute;
    const sag = activeCast.phase === "reeling" ? 0.08 : 0.52;
    const midX = (tipX + bx) * 0.5;
    const midY = Math.min(tipY, by) + 0.45 - sag;
    const midZ = (tipZ + bz) * 0.5;

    for (let i = 0; i <= 20; i += 1) {
      const u = i / 20;
      const inv = 1 - u;
      const px = inv * inv * tipX + 2 * inv * u * midX + u * u * bx;
      const py = inv * inv * tipY + 2 * inv * u * midY + u * u * by;
      const pz = inv * inv * tipZ + 2 * inv * u * midZ + u * u * bz;
      posAttr.setXYZ(i, px, py, pz);
    }
    posAttr.needsUpdate = true;
  });

  return (
    <group>
      {/* Quầy Ngư Cụ & Thu Mua Hải Sản Tươi Bến Du Thuyền (+15% giá bán cá!) */}
      <group
        position={[HARBOR_TACKLE_SHOP_POS.x, 0, HARBOR_TACKLE_SHOP_POS.z]}
        onClick={(e) => {
          e.stopPropagation();
          onOpenShopAtHarbor?.();
        }}
      >
        {/* Sàn gỗ & Quầy hàng hải sản */}
        <mesh position={[0, 0.06, 0]} receiveShadow>
          <boxGeometry args={[3.8, 0.12, 2.6]} />
          <meshStandardMaterial color="#78350F" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.56, 0.45]} castShadow>
          <boxGeometry args={[3.2, 0.88, 0.92]} />
          <meshStandardMaterial color="#0F766E" roughness={0.55} />
        </mesh>
        <mesh position={[0, 1.02, 0.45]}>
          <boxGeometry args={[3.32, 0.08, 1.02]} />
          <meshStandardMaterial color="#FDE68A" roughness={0.45} />
        </mesh>

        {/* Thùng đá ướp cá tươi trên quầy */}
        <mesh position={[-0.75, 1.2, 0.45]} castShadow>
          <boxGeometry args={[1.1, 0.28, 0.65]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.35} />
        </mesh>
        <mesh position={[-0.75, 1.35, 0.45]}>
          <boxGeometry args={[0.98, 0.06, 0.54]} />
          <meshStandardMaterial color="#E0F2FE" roughness={0.2} />
        </mesh>

        {/* Giá trưng bày Cần câu 20 Bậc bên cạnh quầy */}
        <group position={[1.1, 1.05, -0.35]}>
          {[
            [-0.35, "#A3E635"],
            [-0.12, "#38BDF8"],
            [0.12, "#A855F7"],
            [0.35, "#FACC15"],
          ].map(([rx, col], idx) => (
            <mesh
              key={idx}
              position={[Number(rx), 0.75, 0]}
              rotation={[0.14, 0, (idx - 1.5) * -0.06]}
            >
              <cylinderGeometry args={[0.012, 0.025, 1.75, 8]} />
              <meshStandardMaterial
                color={String(col)}
                emissive={String(col)}
                emissiveIntensity={0.35}
              />
            </mesh>
          ))}
        </group>

        {/* 4 cột gỗ + Mái bạt sọc Xanh Biển - Trắng */}
        {[
          [-1.65, -1.05],
          [1.65, -1.05],
          [-1.65, 1.05],
          [1.65, 1.05],
        ].map(([px, pz], i) => (
          <mesh key={i} position={[px, 1.35, pz]} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 2.55, 8]} />
            <meshStandardMaterial color="#92400E" roughness={0.7} />
          </mesh>
        ))}
        <mesh position={[0, 2.68, 0]} rotation={[0.12, 0, 0]} castShadow>
          <boxGeometry args={[4.05, 0.14, 2.95]} />
          <meshStandardMaterial color="#0284C7" roughness={0.5} />
        </mesh>
        <mesh position={[0, 2.76, 0]} rotation={[0.12, 0, 0]}>
          <boxGeometry args={[2.4, 0.06, 2.97]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.45} />
        </mesh>

        <SpritePillLabel
          position={[0, 3.55, 0]}
          text="🎣 Chợ Cá & Cần Câu"
          subtext="Click / [B] Bán cá (+15% Xu) · Mua Mồi & Nâng cấp"
          borderHex="#22D3EE"
          scaleX={3.5}
          scaleY={0.86}
        />
      </group>

      {/* Dây câu + Phao nổi + Vòng sóng nước trực tiếp khi đang quăng cần */}
      {activeCast && (
        <group>
          <primitive object={lineObj} />

          <mesh
            ref={rippleRef}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[
              activeCast.bobberX,
              activeCast.bobberY + 0.02,
              activeCast.bobberZ,
            ]}
          >
            <ringGeometry args={[0.22, 0.34, 24]} />
            <meshBasicMaterial
              color={
                activeCast.phase === "bite"
                  ? "#FACC15"
                  : activeCast.rodAccentHex
              }
              transparent
              opacity={0.75}
              side={THREE.DoubleSide}
            />
          </mesh>

          <group
            ref={bobberGroupRef}
            position={[
              activeCast.bobberX,
              activeCast.bobberY,
              activeCast.bobberZ,
            ]}
          >
            <mesh position={[0, 0.1, 0]}>
              <sphereGeometry args={[0.15, 12, 12]} />
              <meshStandardMaterial
                color="#EF4444"
                emissive="#EF4444"
                emissiveIntensity={activeCast.phase === "bite" ? 0.9 : 0.25}
              />
            </mesh>
            <mesh position={[0, -0.03, 0]}>
              <sphereGeometry args={[0.14, 12, 12]} />
              <meshStandardMaterial color="#FFFFFF" />
            </mesh>
            <mesh position={[0, 0.28, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 0.24, 6]} />
              <meshBasicMaterial color="#FACC15" />
            </mesh>

            {activeCast.phase === "bite" && (
              <SpritePillLabel
                position={[0, 1.15, 0]}
                text="❗ CÁ CẮN! [SPACE]"
                subtext="Nhấn SPACE / CLICK ngay!"
                borderHex="#FACC15"
                scaleX={2.4}
                scaleY={0.76}
              />
            )}
          </group>
        </group>
      )}
    </group>
  );
});
