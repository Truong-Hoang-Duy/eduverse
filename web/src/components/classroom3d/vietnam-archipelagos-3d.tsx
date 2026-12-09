"use client";

import { useFrame } from "@react-three/fiber";
import { memo, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import {
  ARCHIPELAGO_WOODEN_BRIDGES,
  OCEAN_SEABED_Y,
  VIETNAM_SEA_ARCHIPELAGOS,
  type VietnamArchipelagoDef,
} from "@/lib/classroom3d/ocean-diving";

import { SpritePillLabel } from "./sprite-label-3d";
import { RealisticPalmTree3D } from "./world-panorama-3d";

/** Tạo hình Ngôi Sao Vàng 5 Cánh chuẩn Quốc Kỳ Việt Nam bằng `ExtrudeGeometry` (1 lần duy nhất). */
function createFivePointStarGeometry(
  outerR: number,
  innerR: number,
  depth: number
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    // Trong hệ tọa độ 2D của Shape (trục Y hướng lên), góc +PI/2 là đỉnh trên cùng của ngôi sao!
    const angle = Math.PI / 2 + (i * Math.PI) / 5;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
  });
}

/** Cột Cờ Tổ Quốc Việt Nam 3D (Lá cờ Đỏ Sao Vàng 5 cánh tung bay mềm mại trước gió biển). */
function VietnamSovereignFlagpole3D({
  position,
  height = 7.4,
  starGeo,
}: {
  position: [number, number, number];
  height?: number;
  starGeo: THREE.ExtrudeGeometry;
}) {
  const clothRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!clothRef.current) return;
    const t = clock.getElapsedTime();
    clothRef.current.rotation.y = Math.sin(t * 2.6 + position[0] * 0.2) * 0.16;
    clothRef.current.rotation.z = Math.cos(t * 3.1 + position[2] * 0.2) * 0.035;
  });

  return (
    <group position={position}>
      {/* Đài bậc tam cấp đá hoa cương dưới chân cột cờ */}
      <mesh position={[0, 0.14, 0]}>
        <boxGeometry args={[2.2, 0.28, 2.2]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.36, 0]}>
        <boxGeometry args={[1.55, 0.22, 1.55]} />
        <meshStandardMaterial color="#94A3B8" roughness={0.55} />
      </mesh>

      {/* Thân cột cờ inox sáng bóng & quả châu đỉnh cột */}
      <mesh position={[0, height / 2 + 0.35, 0]}>
        <cylinderGeometry args={[0.065, 0.11, height, 10]} />
        <meshStandardMaterial color="#F8FAFC" metalness={0.75} roughness={0.2} />
      </mesh>
      <mesh position={[0, height + 0.42, 0]}>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshStandardMaterial
          color="#FACC15"
          emissive="#F59E0B"
          emissiveIntensity={0.45}
          metalness={0.65}
          roughness={0.25}
        />
      </mesh>

      {/* Lá Quốc Kỳ Đỏ Sao Vàng 5 Cánh tung bay */}
      <group ref={clothRef} position={[0.06, height - 0.55, 0]}>
        <mesh position={[1.05, 0, 0]}>
          <boxGeometry args={[2.1, 1.38, 0.045]} />
          <meshStandardMaterial
            color="#DA251D"
            emissive="#B91C1C"
            emissiveIntensity={0.28}
            roughness={0.52}
          />
        </mesh>
        <mesh position={[1.05, 0, -0.042]} geometry={starGeo}>
          <meshStandardMaterial
            color="#FFFF00"
            emissive="#FACC15"
            emissiveIntensity={0.55}
            roughness={0.3}
          />
        </mesh>
      </group>
    </group>
  );
}

/** Bia Cột Mốc Chủ Quyền Biển Đảo Việt Nam bằng đá Granite khắc Ngôi sao vàng uy nghiêm. */
function SovereigntyMonument3D({
  position,
  rotationY = 0,
  starGeo,
  onInteract,
}: {
  position: [number, number, number];
  rotationY?: number;
  starGeo: THREE.ExtrudeGeometry;
  onInteract?: () => void;
}) {
  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={
        onInteract
          ? (e) => {
              e.stopPropagation();
              onInteract();
            }
          : undefined
      }
    >
      {/* Bệ đá tam cấp */}
      <mesh position={[0, 0.15, 0]}>
        <boxGeometry args={[2.4, 0.3, 1.8]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.4, 0]}>
        <boxGeometry args={[1.85, 0.24, 1.35]} />
        <meshStandardMaterial color="#B91C1C" roughness={0.5} />
      </mesh>
      {/* Thân cột mốc đá hoa cương trắng kem & chóp tháp bút */}
      <mesh position={[0, 1.55, 0]}>
        <boxGeometry args={[1.18, 2.1, 0.78]} />
        <meshStandardMaterial color="#FAF8F5" roughness={0.42} />
      </mesh>
      <mesh position={[0, 2.86, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.78, 0.65, 4]} />
        <meshStandardMaterial color="#DC2626" roughness={0.45} />
      </mesh>
      {/* Quốc huy / Ngôi sao vàng & Bảng đồng đỏ mặt trước */}
      <mesh position={[0, 1.75, 0.41]}>
        <boxGeometry args={[0.88, 1.15, 0.04]} />
        <meshStandardMaterial color="#B91C1C" roughness={0.4} />
      </mesh>
      <mesh
        position={[0, 2.02, 0.41]}
        scale={[0.55, 0.55, 0.8]}
        geometry={starGeo}
      >
        <meshStandardMaterial
          color="#FACC15"
          emissive="#F59E0B"
          emissiveIntensity={0.6}
        />
      </mesh>
      {/* 2 vạch chữ vàng khắc tọa độ chủ quyền */}
      <mesh position={[0, 1.58, 0.44]}>
        <boxGeometry args={[0.66, 0.07, 0.02]} />
        <meshBasicMaterial color="#FDE047" />
      </mesh>
      <mesh position={[0, 1.42, 0.44]}>
        <boxGeometry args={[0.52, 0.06, 0.02]} />
        <meshBasicMaterial color="#FDE047" />
      </mesh>
    </group>
  );
}

/** Cây Bàng Vuông Trường Sa — Hoàng Sa tán xanh thẫm kiên cường trước bão biển. */
function SeaBarringtoniaTree3D({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.2, 0.32, 1.9, 8]} />
        <meshStandardMaterial color="#6B4F3A" roughness={0.85} />
      </mesh>
      <mesh position={[0, 2.35, 0]}>
        <dodecahedronGeometry args={[1.45, 1]} />
        <meshStandardMaterial color="#15803D" roughness={0.72} />
      </mesh>
      <mesh position={[0.75, 2.05, 0.4]}>
        <dodecahedronGeometry args={[0.95, 1]} />
        <meshStandardMaterial color="#16A34A" roughness={0.72} />
      </mesh>
      <mesh position={[-0.7, 2.1, -0.35]}>
        <dodecahedronGeometry args={[0.9, 1]} />
        <meshStandardMaterial color="#22C55E" roughness={0.72} />
      </mesh>
      {/* Hoa bàng vuông trắng phớt hồng tím đặc trưng biển đảo */}
      {[
        [0.5, 2.85, 0.6],
        [-0.55, 2.75, 0.45],
        [0.15, 3.25, -0.35],
      ].map(([fx, fy, fz], idx) => (
        <mesh key={idx} position={[fx, fy, fz]}>
          <sphereGeometry args={[0.14, 7, 7]} />
          <meshBasicMaterial color="#F9A8D4" />
        </mesh>
      ))}
    </group>
  );
}

/** Ngọn Hải Đăng Biển Đảo Việt Nam có đèn pha xoay 360° dẫn đường hàng hải. */
function IslandLighthouse3D({
  position,
  stripeColorHex = "#DC2626",
  bodyColorHex = "#F8FAFC",
}: {
  position: [number, number, number];
  stripeColorHex?: string;
  bodyColorHex?: string;
}) {
  const beaconRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!beaconRef.current) return;
    beaconRef.current.rotation.y = clock.getElapsedTime() * 1.15;
  });

  return (
    <group position={position}>
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[1.35, 1.55, 0.8, 12]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.65} />
      </mesh>
      <mesh position={[0, 2.1, 0]}>
        <cylinderGeometry args={[0.98, 1.25, 2.6, 12]} />
        <meshStandardMaterial color={bodyColorHex} roughness={0.45} />
      </mesh>
      <mesh position={[0, 4.1, 0]}>
        <cylinderGeometry args={[0.82, 0.98, 1.45, 12]} />
        <meshStandardMaterial color={stripeColorHex} roughness={0.45} />
      </mesh>
      <mesh position={[0, 5.45, 0]}>
        <cylinderGeometry args={[0.7, 0.82, 1.25, 12]} />
        <meshStandardMaterial color={bodyColorHex} roughness={0.45} />
      </mesh>
      {/* Đài đèn lồng kính Hải đăng */}
      <mesh position={[0, 6.25, 0]}>
        <cylinderGeometry args={[0.92, 0.92, 0.28, 12]} />
        <meshStandardMaterial color="#1E293B" roughness={0.4} />
      </mesh>
      <group ref={beaconRef} position={[0, 6.72, 0]}>
        <mesh>
          <cylinderGeometry args={[0.56, 0.56, 0.78, 10]} />
          <meshStandardMaterial
            color="#FEF08A"
            emissive="#FACC15"
            emissiveIntensity={1.6}
          />
        </mesh>
      </group>
      <mesh position={[0, 7.42, 0]}>
        <coneGeometry args={[0.88, 0.75, 12]} />
        <meshStandardMaterial color={stripeColorHex} roughness={0.4} />
      </mesh>
    </group>
  );
}

/** Cầu cảng đón tàu & bậc lên bờ tại mỗi đảo (hỗ trợ Click-to-Walk thẳng lên đảo!). */
function IslandHarborPier3D({
  arch,
  onWalkClick,
}: {
  arch: VietnamArchipelagoDef;
  onWalkClick?: (pt: THREE.Vector3) => void;
}) {
  const dx = arch.pierSeaX - arch.x;
  const dz = arch.pierSeaZ - arch.z;
  const angle = Math.atan2(dx, dz);
  const startR = arch.dryRadius - 1.2;
  const pierLen = 7.4;
  const midR = startR + pierLen / 2;
  const px = arch.x + Math.sin(angle) * midR;
  const pz = arch.z + Math.cos(angle) * midR;

  return (
    <group
      position={[px, arch.deckY - 0.14, pz]}
      rotation={[0, angle, 0]}
      onClick={
        onWalkClick
          ? (e) => {
              e.stopPropagation();
              onWalkClick(e.point.clone());
            }
          : undefined
      }
    >
      <mesh position={[0, 0.12, 0]}>
        <boxGeometry args={[2.8, 0.24, pierLen]} />
        <meshStandardMaterial color="#D6B384" roughness={0.68} />
      </mesh>
      {[-1.15, 1.15].map((cx) =>
        [-2.4, 0, 2.4].map((cz) => (
          <mesh key={`${cx}-${cz}`} position={[cx, -0.85, cz]}>
            <cylinderGeometry args={[0.12, 0.14, 1.9, 7]} />
            <meshStandardMaterial color="#64748B" roughness={0.6} />
          </mesh>
        ))
      )}
    </group>
  );
}

/**
 * HỆ THỐNG QUẦN ĐẢO HOÀNG SA · QUẦN ĐẢO TRƯỜNG SA · NHÀ GIÀN DK1 · LÝ SƠN · CÔN ĐẢO · PHÚ QUỐC 3D:
 * - Bọc `React.memo` giữ 60–144 FPS ổn định.
 * - Mỗi đảo đều có Thềm San Hô Đáy Biển cắm xuống `y = -8.6m` (lặn xuống dưới đảo nhìn rõ móng san hô thật, không lơ lửng!),
 *   Bãi Cát Vàng thoai thoải (bơi/lặn vào tự động ngoi lên đi bộ trên đảo!), Cầu cảng, Cột Cờ Đỏ Sao Vàng & Cột Mốc Chủ Quyền `[E]`.
 */
export const VietnamArchipelagos3D = memo(function VietnamArchipelagos3D({
  visitedArchipelagoIds,
  onGroundClick,
  onVisitArchipelago,
}: {
  visitedArchipelagoIds: string[];
  onGroundClick?: (point: THREE.Vector3) => void;
  onVisitArchipelago?: (arch: VietnamArchipelagoDef) => void;
}) {
  const starGeo = useMemo(
    () => createFivePointStarGeometry(0.36, 0.145, 0.085),
    []
  );

  useEffect(() => () => starGeo.dispose(), [starGeo]);

  return (
    <group>
      {/* 1. CẦU GỖ VƯỢT BIỂN NỐI ĐẢO CHÍNH HOÀNG SA / TRƯỜNG SA VỚI CÁC ĐẢO SAN HÔ VỆ TINH */}
      {ARCHIPELAGO_WOODEN_BRIDGES.map((br) => {
        const dx = br.bx - br.ax;
        const dz = br.bz - br.az;
        const len = Math.hypot(dx, dz);
        const mx = (br.ax + br.bx) / 2;
        const mz = (br.az + br.bz) / 2;
        const yaw = Math.atan2(dx, dz);
        const postCount = Math.max(3, Math.floor(len / 4.5));

        return (
          <group
            key={br.id}
            position={[mx, br.deckY, mz]}
            rotation={[0, yaw, 0]}
            onClick={
              onGroundClick
                ? (e) => {
                    e.stopPropagation();
                    onGroundClick(e.point.clone());
                  }
                : undefined
            }
          >
            {/* Mặt sàn cầu gỗ đi bộ qua biển */}
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[br.halfWidth * 1.75, 0.18, len]} />
              <meshStandardMaterial color="#C69C6D" roughness={0.72} />
            </mesh>
            {/* Tay vịn lan can gỗ hai bên */}
            {[-br.halfWidth * 0.82, br.halfWidth * 0.82].map((rx, ri) => (
              <mesh key={ri} position={[rx, 0.55, 0]}>
                <boxGeometry args={[0.09, 0.09, len]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.5} />
              </mesh>
            ))}
            {/* Cọc trụ cầu cắm xuống lòng biển */}
            {Array.from({ length: postCount }, (_, pi) => {
              const pz = -len / 2 + ((pi + 0.5) * len) / postCount;
              return (
                <group key={pi} position={[0, 0, pz]}>
                  {[-br.halfWidth * 0.78, br.halfWidth * 0.78].map((px, xi) => (
                    <mesh key={xi} position={[px, -0.75, 0]}>
                      <cylinderGeometry args={[0.1, 0.12, 2.6, 6]} />
                      <meshStandardMaterial color="#785A3C" roughness={0.75} />
                    </mesh>
                  ))}
                </group>
              );
            })}
          </group>
        );
      })}

      {/* 2. SÁU QUẦN ĐẢO & HẢI ĐẢO THIÊNG LIÊNG VIỆT NAM */}
      {VIETNAM_SEA_ARCHIPELAGOS.map((arch) => {
        const visited = visitedArchipelagoIds.includes(arch.id);
        const isRig = arch.id === "nha_gian_dk1";
        const reefHeight = arch.deckY - OCEAN_SEABED_Y - 0.5;

        return (
          <group key={arch.id}>
            {/* A) ĐẢO CHÍNH HOẶC NHÀ GIÀN DK1 */}
            <group position={[arch.x, 0, arch.z]}>
              {!isRig ? (
                <>
                  {/* Thềm Đá San Hô Dưới Nước nối từ Đáy Đại Dương (y = -8.6) lên Chân Đảo! */}
                  <mesh position={[0, OCEAN_SEABED_Y + reefHeight / 2, 0]}>
                    <cylinderGeometry
                      args={[
                        arch.beachRadius * 0.92,
                        arch.shoalRadius * 1.04,
                        reefHeight,
                        24,
                      ]}
                    />
                    <meshStandardMaterial color="#2D6A73" roughness={0.88} />
                  </mesh>

                  {/* Bãi Cát Vàng San Hô Thoai Thoải (Click-to-Walk/Swim trực tiếp lên đảo!) */}
                  <mesh
                    position={[0, arch.deckY - 0.62, 0]}
                    onClick={
                      onGroundClick
                        ? (e) => {
                            e.stopPropagation();
                            onGroundClick(e.point.clone());
                          }
                        : undefined
                    }
                  >
                    <cylinderGeometry
                      args={[arch.dryRadius + 0.4, arch.beachRadius, 1.24, 28]}
                    />
                    <meshStandardMaterial color="#F3D59B" roughness={0.78} />
                  </mesh>

                  {/* Thảm Cỏ Xanh & Quảng Trường Sân Đảo Khô Ráo */}
                  <mesh
                    position={[0, arch.deckY - 0.08, 0]}
                    onClick={
                      onGroundClick
                        ? (e) => {
                            e.stopPropagation();
                            onGroundClick(e.point.clone());
                          }
                        : undefined
                    }
                  >
                    <cylinderGeometry
                      args={[arch.dryRadius, arch.dryRadius + 0.35, 0.22, 28]}
                    />
                    <meshStandardMaterial color="#4ADE80" roughness={0.74} />
                  </mesh>

                  {/* Sân Đá Quảng Trường Cột Cờ & Cột Mốc Chủ Quyền */}
                  <mesh
                    position={[0, arch.deckY + 0.03, 0]}
                    onClick={
                      onGroundClick
                        ? (e) => {
                            e.stopPropagation();
                            onGroundClick(e.point.clone());
                          }
                        : undefined
                    }
                  >
                    <cylinderGeometry args={[5.4, 5.6, 0.08, 24]} />
                    <meshStandardMaterial color="#E2E8F0" roughness={0.55} />
                  </mesh>
                </>
              ) : (
                /* NHÀ GIÀN DK1 TRÊN THỀM LỤC ĐỊA PHÍA NAM: 4 Chân Thép Vàng Cam cắm sâu xuống Đáy Biển y = -8.6! */
                <group
                  onClick={
                    onGroundClick
                      ? (e) => {
                          e.stopPropagation();
                          onGroundClick(e.point.clone());
                        }
                      : undefined
                  }
                >
                  {[
                    [-4.6, -4.6],
                    [4.6, -4.6],
                    [-4.6, 4.6],
                    [4.6, 4.6],
                  ].map(([lx, lz], li) => (
                    <mesh
                      key={li}
                      position={[
                        lx,
                        (arch.deckY + OCEAN_SEABED_Y) / 2,
                        lz,
                      ]}
                    >
                      <cylinderGeometry
                        args={[
                          0.36,
                          0.52,
                          arch.deckY - OCEAN_SEABED_Y + 0.3,
                          10,
                        ]}
                      />
                      <meshStandardMaterial
                        color="#F59E0B"
                        metalness={0.55}
                        roughness={0.35}
                      />
                    </mesh>
                  ))}
                  {/* Thanh giằng thép chữ X chống bão đại dương */}
                  {[-4.6, 4.6].map((zSide, zi) => (
                    <group key={zi} position={[0, -3.2, zSide]}>
                      <mesh rotation={[0, 0, 0.72]}>
                        <cylinderGeometry args={[0.14, 0.14, 11.5, 6]} />
                        <meshStandardMaterial color="#D97706" metalness={0.5} />
                      </mesh>
                      <mesh rotation={[0, 0, -0.72]}>
                        <cylinderGeometry args={[0.14, 0.14, 11.5, 6]} />
                        <meshStandardMaterial color="#D97706" metalness={0.5} />
                      </mesh>
                    </group>
                  ))}
                  {/* Sàn Thép Chính Nhà Giàn DK1 & Khối Nhà Công Tác Xanh-Trắng + Sân Đỗ Trực Thăng Helipad */}
                  <mesh position={[0, arch.deckY - 0.12, 0]}>
                    <boxGeometry args={[13.2, 0.34, 13.2]} />
                    <meshStandardMaterial
                      color="#475569"
                      metalness={0.45}
                      roughness={0.5}
                    />
                  </mesh>
                  <mesh position={[0, arch.deckY + 1.45, 2.2]}>
                    <boxGeometry args={[8.4, 2.8, 5.6]} />
                    <meshStandardMaterial color="#F8FAFC" roughness={0.42} />
                  </mesh>
                  <mesh position={[0, arch.deckY + 2.95, 2.2]}>
                    <boxGeometry args={[8.8, 0.25, 6.0]} />
                    <meshStandardMaterial color="#0284C7" roughness={0.4} />
                  </mesh>
                  {/* Sân Đỗ Trực Thăng Helipad Chữ H trên nóc Nhà Giàn DK1 */}
                  <mesh
                    position={[0, arch.deckY + 3.12, 2.2]}
                    rotation={[-Math.PI / 2, 0, 0]}
                  >
                    <ringGeometry args={[1.85, 2.15, 24]} />
                    <meshBasicMaterial color="#FACC15" />
                  </mesh>
                  {/* Cầu thang cập tàu từ mặt biển lên sàn Nhà giàn */}
                  <mesh
                    position={[-3.0, arch.deckY - 0.72, -7.8]}
                    rotation={[0.38, 0, 0]}
                  >
                    <boxGeometry args={[2.4, 0.18, 4.4]} />
                    <meshStandardMaterial color="#F59E0B" roughness={0.5} />
                  </mesh>
                </group>
              )}

              {/* Cột Cờ Tổ Quốc Đỏ Sao Vàng & Cột Mốc Chủ Quyền trên mọi Đảo Việt Nam */}
              <VietnamSovereignFlagpole3D
                position={[-1.9, arch.deckY + 0.04, -0.6]}
                height={isRig ? 6.8 : 7.8}
                starGeo={starGeo}
              />
              <SovereigntyMonument3D
                position={[1.7, arch.deckY + 0.04, -0.6]}
                rotationY={isRig ? Math.PI : -Math.PI / 4}
                starGeo={starGeo}
                onInteract={() => onVisitArchipelago?.(arch)}
              />

              {/* Biển Tên Đảo Gọn Một Dòng Trên Cột Mốc Chủ Quyền */}
              <SpritePillLabel
                position={[0, arch.deckY + 3.6, -0.6]}
                text={`${arch.emoji} ${arch.shortName}${visited ? " ✓" : ""}`}
                bgHex={visited ? "#064E3B" : "#7F1D1D"}
                borderHex={visited ? "#34D399" : "#FACC15"}
                textHex="#FEF08A"
                scaleX={2.8}
                scaleY={0.54}
                revealDistance={26}
              />

              {/* KIẾN TRÚC ĐẶC TRƯNG TỪNG QUẦN ĐẢO */}
              {arch.id === "hoang_sa" && (
                <>
                  <IslandLighthouse3D
                    position={[5.8, arch.deckY, -4.6]}
                    stripeColorHex="#DC2626"
                  />
                  {/* Trạm Khí Tượng Thủy Văn & Radar Biển Đông Hoàng Sa */}
                  <group position={[4.5, arch.deckY, 5.2]}>
                    <mesh position={[0, 1.1, 0]}>
                      <boxGeometry args={[3.6, 2.2, 3.2]} />
                      <meshStandardMaterial color="#F8FAFC" roughness={0.45} />
                    </mesh>
                    <mesh position={[0, 2.85, 0]}>
                      <sphereGeometry args={[1.35, 16, 12]} />
                      <meshStandardMaterial color="#E0F2FE" roughness={0.25} />
                    </mesh>
                  </group>
                  <SeaBarringtoniaTree3D position={[-6.4, arch.deckY, 4.5]} />
                  <SeaBarringtoniaTree3D
                    position={[-5.8, arch.deckY, -5.8]}
                    scale={0.9}
                  />
                  <RealisticPalmTree3D
                    position={[1.2, arch.deckY, 7.6]}
                    scale={0.95}
                    leanYaw={0.4}
                  />
                </>
              )}

              {arch.id === "truong_sa" && (
                <>
                  <IslandLighthouse3D
                    position={[6.4, arch.deckY, -5.0]}
                    stripeColorHex="#F59E0B"
                  />
                  {/* Ngôi Chùa Trường Sa mái ngói đỏ cong truyền thống hướng ra biển Đông */}
                  <group
                    position={[4.2, arch.deckY, 5.4]}
                    rotation={[0, -Math.PI / 3, 0]}
                  >
                    <mesh position={[0, 1.05, 0]}>
                      <boxGeometry args={[4.2, 2.1, 3.4]} />
                      <meshStandardMaterial color="#FEF3C7" roughness={0.55} />
                    </mesh>
                    <mesh
                      position={[0, 2.55, 0]}
                      rotation={[0, Math.PI / 4, 0]}
                    >
                      <coneGeometry args={[3.4, 1.35, 4]} />
                      <meshStandardMaterial color="#B91C1C" roughness={0.48} />
                    </mesh>
                    <mesh
                      position={[0, 3.35, 0]}
                      rotation={[0, Math.PI / 4, 0]}
                    >
                      <coneGeometry args={[2.1, 0.95, 4]} />
                      <meshStandardMaterial color="#DC2626" roughness={0.45} />
                    </mesh>
                  </group>
                  <SeaBarringtoniaTree3D position={[-6.8, arch.deckY, 5.2]} />
                  <SeaBarringtoniaTree3D
                    position={[-6.2, arch.deckY, -5.4]}
                    scale={1.08}
                  />
                  <RealisticPalmTree3D
                    position={[0.4, arch.deckY, -8.2]}
                    scale={0.95}
                    leanYaw={-0.6}
                  />
                </>
              )}

              {arch.id === "ly_son" && (
                <>
                  {/* Vòm Đá Nham Thạch Cổng Tò Vò Lý Sơn bên bờ sóng */}
                  <group position={[-5.2, arch.deckY - 0.2, 4.8]} rotation={[0, 0.5, 0]}>
                    <mesh position={[0, 1.6, 0]}>
                      <torusGeometry args={[2.5, 0.72, 10, 18, Math.PI]} />
                      <meshStandardMaterial color="#475569" roughness={0.9} />
                    </mesh>
                  </group>
                  {/* Miệng Núi Lửa Thới Lới xanh mướt */}
                  <mesh position={[4.8, arch.deckY + 1.35, -3.5]}>
                    <cylinderGeometry args={[2.2, 4.2, 2.7, 16]} />
                    <meshStandardMaterial color="#16A34A" roughness={0.8} />
                  </mesh>
                  <RealisticPalmTree3D
                    position={[-5.5, arch.deckY, -4.6]}
                    scale={0.9}
                    leanYaw={0.8}
                  />
                </>
              )}

              {arch.id === "con_dao" && (
                <>
                  <IslandLighthouse3D
                    position={[4.8, arch.deckY, 3.8]}
                    stripeColorHex="#0EA5E9"
                  />
                  {/* Trạm Bảo Tồn Rùa Biển Xanh Côn Đảo & 2 chú rùa biển trên bãi cát */}
                  {[
                    [-5.6, 4.2, 0.4],
                    [-3.8, 6.2, -0.3],
                  ].map(([tx, tz, rot], ti) => (
                    <group
                      key={ti}
                      position={[tx, arch.deckY + 0.12, tz]}
                      rotation={[0, rot, 0]}
                    >
                      <mesh scale={[1.1, 0.45, 1.35]}>
                        <sphereGeometry args={[0.55, 10, 8]} />
                        <meshStandardMaterial color="#047857" roughness={0.5} />
                      </mesh>
                      <mesh position={[0, 0.05, 0.75]}>
                        <sphereGeometry args={[0.22, 8, 8]} />
                        <meshStandardMaterial color="#10B981" />
                      </mesh>
                    </group>
                  ))}
                  <SeaBarringtoniaTree3D position={[-5.2, arch.deckY, -4.5]} />
                </>
              )}

              {arch.id === "phu_quoc" && (
                <>
                  {/* Hai Nhánh Cầu Hôn (Kiss Bridge) Vươn Ra Biển Hoàng Hôn Phú Quốc */}
                  <group position={[-6.5, arch.deckY, 0]}>
                    <mesh
                      position={[-2.4, 0.65, -2.6]}
                      rotation={[0, 0.35, -0.08]}
                    >
                      <boxGeometry args={[6.2, 0.22, 1.25]} />
                      <meshStandardMaterial color="#FB7185" roughness={0.4} />
                    </mesh>
                    <mesh
                      position={[-2.4, 0.65, 2.6]}
                      rotation={[0, -0.35, -0.08]}
                    >
                      <boxGeometry args={[6.2, 0.22, 1.25]} />
                      <meshStandardMaterial color="#F59E0B" roughness={0.4} />
                    </mesh>
                  </group>
                  <RealisticPalmTree3D
                    position={[5.4, arch.deckY, 4.8]}
                    scale={1.0}
                    leanYaw={0.6}
                  />
                  <RealisticPalmTree3D
                    position={[5.2, arch.deckY, -5.2]}
                    scale={0.92}
                    leanYaw={-0.7}
                  />
                </>
              )}
            </group>

            {/* Cầu cảng đón tàu cho các đảo san hô */}
            {!isRig && (
              <IslandHarborPier3D arch={arch} onWalkClick={onGroundClick} />
            )}

            {/* B) CÁC ĐẢO SAN HÔ VỆ TINH THUỘC QUẦN ĐẢO HOÀNG SA (PHÚ LÂM · TRI TÔN) & TRƯỜNG SA (SINH TỒN · ĐÁ TÂY) */}
            {arch.satellites.map((sat) => {
              const satReefH = sat.deckY - OCEAN_SEABED_Y - 0.5;
              return (
                <group key={sat.id} position={[sat.x, 0, sat.z]}>
                  <mesh position={[0, OCEAN_SEABED_Y + satReefH / 2, 0]}>
                    <cylinderGeometry
                      args={[
                        sat.beachRadius * 0.9,
                        (sat.beachRadius + 3.8) * 1.02,
                        satReefH,
                        18,
                      ]}
                    />
                    <meshStandardMaterial color="#2D6A73" roughness={0.88} />
                  </mesh>
                  <mesh
                    position={[0, sat.deckY - 0.55, 0]}
                    onClick={
                      onGroundClick
                        ? (e) => {
                            e.stopPropagation();
                            onGroundClick(e.point.clone());
                          }
                        : undefined
                    }
                  >
                    <cylinderGeometry
                      args={[sat.dryRadius + 0.3, sat.beachRadius, 1.1, 22]}
                    />
                    <meshStandardMaterial color="#F3D59B" roughness={0.8} />
                  </mesh>
                  <mesh
                    position={[0, sat.deckY - 0.06, 0]}
                    onClick={
                      onGroundClick
                        ? (e) => {
                            e.stopPropagation();
                            onGroundClick(e.point.clone());
                          }
                        : undefined
                    }
                  >
                    <cylinderGeometry
                      args={[sat.dryRadius, sat.dryRadius + 0.25, 0.2, 22]}
                    />
                    <meshStandardMaterial color="#4ADE80" roughness={0.75} />
                  </mesh>
                  <VietnamSovereignFlagpole3D
                    position={[0, sat.deckY + 0.02, 0]}
                    height={5.2}
                    starGeo={starGeo}
                  />
                  <SeaBarringtoniaTree3D
                    position={[2.4, sat.deckY, 1.8]}
                    scale={0.78}
                  />
                  <SpritePillLabel
                    position={[0, sat.deckY + 6.3, 0]}
                    text={`🇻🇳 ${sat.name}`}
                    borderHex="#FACC15"
                    bgHex="#7F1D1D"
                    textHex="#FEF08A"
                    scaleX={2.7}
                    scaleY={0.64}
                  />
                </group>
              );
            })}
          </group>
        );
      })}
    </group>
  );
});
