"use client";

import { useFrame } from "@react-three/fiber";
import { memo, type MutableRefObject, useRef } from "react";
import * as THREE from "three";

import {
  BUILDING_ENTRANCE_PORTALS,
  BUILDING_FLOOR_HEIGHT_M,
  CITY_PERIMETER_FENCE_SEGMENTS,
  detectContainingBuilding,
  type BuildingDoorPortalDef,
  type BuildingElevatorDef,
  type CampusFenceSegmentDef,
} from "@/lib/classroom3d/city-buildings";

import { SpritePillLabel } from "./sprite-label-3d";

export interface CityBuildingsAndRealism3DProps {
  shadowsEnabled: boolean;
  selfPosRef: MutableRefObject<{ x: number; y: number; z: number }>;
  onFloorClick: (pt: THREE.Vector3) => void;
  onOpenElevator: (elevatorId: BuildingElevatorDef["id"]) => void;
  onOpenIndoorStore: (storeId: string) => void;
}

/** 🧱 Đoạn Bờ Rào Kiến Trúc (Tường đá + Sắt mỹ thuật Học viện / Rào gỗ trắng Công viên / Bờ gạch cây xanh). */
function ArchitecturalFenceSegment3D({
  seg,
  shadowsEnabled,
}: {
  seg: CampusFenceSegmentDef;
  shadowsEnabled: boolean;
}) {
  const rotY = seg.axis === "x" ? 0 : Math.PI / 2;
  const postCount = Math.max(2, Math.round(seg.length / 4.8) + 1);
  const barCount = Math.max(6, Math.round(seg.length / 0.55));

  if (seg.style === "garden_white_picket") {
    const picketCount = Math.max(8, Math.round(seg.length / 0.48));
    return (
      <group position={[seg.x, 0, seg.z]} rotation={[0, rotY, 0]}>
        {/* 2 Thanh ngang rào gỗ trắng */}
        {[0.35, 0.82].map((ry) => (
          <mesh key={ry} position={[0, ry, 0]}>
            <boxGeometry args={[seg.length, 0.08, 0.08]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.55} />
          </mesh>
        ))}
        {/* Các thanh gỗ dọc nhọn đầu */}
        {Array.from({ length: picketCount }, (_, idx) => {
          const px =
            -seg.length / 2 +
            (idx / Math.max(1, picketCount - 1)) * seg.length;
          return (
            <mesh
              key={idx}
              position={[px, 0.55, 0]}
              castShadow={shadowsEnabled}
            >
              <boxGeometry args={[0.11, 1.06, 0.05]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.5} />
            </mesh>
          );
        })}
        {/* Bụi hoa hồng cắt tỉa dọc chân rào */}
        <mesh position={[0, 0.24, 0.22]}>
          <boxGeometry args={[seg.length - 0.3, 0.44, 0.36]} />
          <meshStandardMaterial color="#34A853" roughness={0.82} />
        </mesh>
        {[-0.32, 0, 0.32].map((r, ri) => (
          <mesh key={ri} position={[seg.length * r, 0.48, 0.24]}>
            <dodecahedronGeometry args={[0.18, 0]} />
            <meshStandardMaterial color="#FB7185" roughness={0.6} />
          </mesh>
        ))}
      </group>
    );
  }

  if (seg.style === "urban_brick_hedge") {
    return (
      <group position={[seg.x, 0, seg.z]} rotation={[0, rotY, 0]}>
        <mesh position={[0, 0.28, 0]} castShadow={shadowsEnabled}>
          <boxGeometry args={[seg.length, 0.56, 0.42]} />
          <meshStandardMaterial color="#B5654D" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.59, 0]}>
          <boxGeometry args={[seg.length + 0.1, 0.08, 0.48]} />
          <meshStandardMaterial color="#E7DEC8" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.98, 0]} castShadow={shadowsEnabled}>
          <boxGeometry args={[seg.length - 0.4, 0.72, 0.36]} />
          <meshStandardMaterial color="#2D8A56" roughness={0.82} />
        </mesh>
      </group>
    );
  }

  // Phong cách `academy_wrought_iron`: Chân tường đá hoa cương + Song sắt mỹ thuật mạ đồng + Trụ đèn cầu ấm
  return (
    <group position={[seg.x, 0, seg.z]} rotation={[0, rotY, 0]}>
      {/* Chân đế tường đá Travertine 0.48m */}
      <mesh position={[0, 0.24, 0]} castShadow={shadowsEnabled}>
        <boxGeometry args={[seg.length, 0.48, 0.36]} />
        <meshStandardMaterial color="#DFD3C3" roughness={0.68} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[seg.length + 0.08, 0.07, 0.42]} />
        <meshStandardMaterial color="#C5B49E" roughness={0.55} />
      </mesh>
      {/* Hàng rào cây xanh cắt tỉa chạy ôm chân tường */}
      <mesh position={[0, 0.34, 0.28]}>
        <boxGeometry args={[Math.max(0.4, seg.length - 0.8), 0.58, 0.32]} />
        <meshStandardMaterial color="#2E7D5B" roughness={0.82} />
      </mesh>
      {/* 2 Thanh giằng sắt sơn tĩnh điện đen */}
      {[0.72, 1.48].map((ry) => (
        <mesh key={ry} position={[0, ry, 0]}>
          <boxGeometry args={[seg.length, 0.06, 0.07]} />
          <meshStandardMaterial color="#1E293B" metalness={0.5} roughness={0.38} />
        </mesh>
      ))}
      {/* Dàn song sắt đứng + Mũi giáo mạ vàng đồng */}
      {Array.from({ length: barCount }, (_, idx) => {
        const bx =
          -seg.length / 2 +
          0.3 +
          (idx / Math.max(1, barCount - 1)) * Math.max(0.2, seg.length - 0.6);
        return (
          <group key={idx} position={[bx, 0, 0]}>
            <mesh position={[0, 1.06, 0]}>
              <boxGeometry args={[0.045, 1.12, 0.045]} />
              <meshStandardMaterial
                color="#1E293B"
                metalness={0.55}
                roughness={0.35}
              />
            </mesh>
            <mesh position={[0, 1.66, 0]}>
              <coneGeometry args={[0.045, 0.12, 4]} />
              <meshStandardMaterial
                color="#F59E0B"
                metalness={0.65}
                roughness={0.28}
              />
            </mesh>
          </group>
        );
      })}
      {/* Các cột trụ đá chia nhịp + Đèn cầu vàng ấm ở 2 trụ đầu hồi */}
      {Array.from({ length: postCount }, (_, idx) => {
        const px =
          -seg.length / 2 +
          (idx / Math.max(1, postCount - 1)) * seg.length;
        const isEnd = idx === 0 || idx === postCount - 1;
        return (
          <group key={`post-${idx}`} position={[px, 0, 0]}>
            <mesh position={[0, 0.88, 0]} castShadow={shadowsEnabled}>
              <boxGeometry args={[0.48, 1.76, 0.48]} />
              <meshStandardMaterial color="#E6DCD0" roughness={0.6} />
            </mesh>
            <mesh position={[0, 1.8, 0]}>
              <boxGeometry args={[0.58, 0.1, 0.58]} />
              <meshStandardMaterial color="#B68F66" roughness={0.5} />
            </mesh>
            {seg.endPillars && isEnd && (
              <mesh position={[0, 2.02, 0]}>
                <sphereGeometry args={[0.17, 10, 10]} />
                <meshStandardMaterial
                  color="#FEF3C7"
                  emissive="#F59E0B"
                  emissiveIntensity={0.95}
                />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

/** 🏛️ Nâng cấp Kiến Trúc Phòng Học Thật Hơn (Lam gỗ, Cửa sổ có rèm, Điều hòa 24°C, Tủ Locker, Cây nước & Tiện ích phố). */
function RealisticRoomsAndStreetDetails3D({
  shadowsEnabled,
}: {
  shadowsEnabled: boolean;
}) {
  const lockerColors = ["#2B8A9C", "#E07A5F", "#E9C46A", "#7E9A81"];

  return (
    <group>
      {/* --- 1. CỔNG CHÍNH ĐÁ HOA CƯƠNG KHUÔN VIÊN HỌC VIỆN CODELUMA (x = -24.0, z = -6.9) --- */}
      {[-28.2, -19.8].map((gx, gi) => (
        <group key={`acad-gate-${gi}`} position={[gx, 0, -6.9]}>
          <mesh position={[0, 1.35, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[0.82, 2.7, 0.82]} />
            <meshStandardMaterial color="#EFE7DC" roughness={0.55} />
          </mesh>
          <mesh position={[0, 2.78, 0]}>
            <boxGeometry args={[0.98, 0.16, 0.98]} />
            <meshStandardMaterial color="#2B8A9C" roughness={0.45} />
          </mesh>
          <mesh position={[0, 3.08, 0]}>
            <sphereGeometry args={[0.24, 12, 12]} />
            <meshStandardMaterial
              color="#FEF08A"
              emissive="#F59E0B"
              emissiveIntensity={1.2}
            />
          </mesh>
        </group>
      ))}
      {/* Vòm sắt mỹ thuật Cổng Khuôn Viên Học Viện (cao 4.6m xe & người đi qua thoải mái) */}
      <mesh position={[-24.0, 4.15, -6.9]}>
        <boxGeometry args={[9.2, 0.28, 0.24]} />
        <meshStandardMaterial color="#1E293B" metalness={0.5} roughness={0.4} />
      </mesh>

      {/* --- 2. NỘI THẤT THẬT HƠN CHO TÒA HỌC VIỆN CODELUMA (x ∈ [-51.5..-11], z ∈ [-36.2..-8.8]) --- */}
      {/* Ốp lam gỗ sồi chân tường (Wainscoting) + Phào chỉ chân tường & trần dọc tường hậu */}
      <mesh position={[-31.2, 0.56, -35.93]}>
        <boxGeometry args={[40.4, 1.12, 0.12]} />
        <meshStandardMaterial color="#D4B28C" roughness={0.58} />
      </mesh>
      <mesh position={[-31.2, 1.15, -35.9]}>
        <boxGeometry args={[40.5, 0.08, 0.16]} />
        <meshStandardMaterial color="#A47951" roughness={0.48} />
      </mesh>
      <mesh position={[-31.2, 5.42, -35.9]}>
        <boxGeometry args={[41.4, 0.24, 0.36]} />
        <meshStandardMaterial color="#C89F74" roughness={0.5} />
      </mesh>

      {/* 4 Cột Trụ Gạch Đá Kiến Trúc ở 4 Góc Tòa Học Viện + Dầm Viền Mái Đua (tạo độ dày tường thật!) */}
      {[
        [-51.45, -36.15],
        [-11.05, -36.15],
        [-51.45, -8.85],
        [-11.05, -8.85],
      ].map(([cx, cz], ci) => (
        <mesh
          key={`acad-pilaster-${ci}`}
          position={[cx, 1.85, cz]}
          castShadow={shadowsEnabled}
        >
          <boxGeometry args={[0.68, 3.7, 0.68]} />
          <meshStandardMaterial color="#DFD3C3" roughness={0.6} />
        </mesh>
      ))}

      {/* 3 Khung Cửa Sổ Kiến Trúc có Kính Sáng, Rèm Sáo Ngang & Chậu Cây Bậu Cửa trên tường hậu */}
      {[-47.5, -41.5, -13.6].map((wx, wi) => (
        <group key={`acad-win-${wi}`} position={[wx, 2.75, -35.92]}>
          {/* Khung bao gỗ sồi */}
          <mesh>
            <boxGeometry args={[3.1, 2.15, 0.14]} />
            <meshStandardMaterial color="#8B5E3C" roughness={0.52} />
          </mesh>
          {/* Kính sáng bầu trời */}
          <mesh position={[0, 0, 0.05]}>
            <planeGeometry args={[2.76, 1.84]} />
            <meshStandardMaterial
              color="#E0F2FE"
              emissive="#BAE6FD"
              emissiveIntensity={0.35}
              roughness={0.18}
            />
          </mesh>
          {/* Đố chữ thập + Rèm sáo ngang nửa trên */}
          <mesh position={[0, 0, 0.08]}>
            <boxGeometry args={[0.08, 1.84, 0.05]} />
            <meshStandardMaterial color="#F8FAFC" />
          </mesh>
          {[0.42, 0.62, 0.82].map((by, bi) => (
            <mesh key={bi} position={[0, by, 0.09]}>
              <boxGeometry args={[2.72, 0.05, 0.04]} />
              <meshStandardMaterial color="#FEF3C7" />
            </mesh>
          ))}
          {/* Bậu cửa sổ + Chậu sen đá nhỏ */}
          <mesh position={[0, -1.1, 0.16]}>
            <boxGeometry args={[3.28, 0.1, 0.34]} />
            <meshStandardMaterial color="#E6D5BF" roughness={0.55} />
          </mesh>
          <mesh position={[-0.75, -0.94, 0.18]}>
            <cylinderGeometry args={[0.14, 0.11, 0.22, 10]} />
            <meshStandardMaterial color="#E07A5F" />
          </mesh>
          <mesh position={[-0.75, -0.74, 0.18]}>
            <dodecahedronGeometry args={[0.16, 0]} />
            <meshStandardMaterial color="#2A9D8F" />
          </mesh>
        </group>
      ))}

      {/* 2 Máy Điều Hòa Nhiệt Độ Treo Tường (Split Air Conditioners 24°C) */}
      {[-35.2, -16.8].map((ax, ai) => (
        <group key={`acad-ac-${ai}`} position={[ax, 4.65, -35.68]}>
          <mesh castShadow={shadowsEnabled}>
            <boxGeometry args={[2.15, 0.56, 0.44]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.32} />
          </mesh>
          <mesh position={[0, -0.18, 0.23]}>
            <boxGeometry args={[1.92, 0.07, 0.04]} />
            <meshStandardMaterial color="#CBD5E1" />
          </mesh>
          {/* Đèn LED báo 24°C xanh ngọc */}
          <mesh position={[0.78, 0.06, 0.23]}>
            <planeGeometry args={[0.24, 0.12]} />
            <meshBasicMaterial color="#34D399" />
          </mesh>
        </group>
      ))}

      {/* Dãy Tủ Locker Cá Nhân Học Viên 12 Ngăn sát Tường Đông Phòng Học (x = -11.45, z = -30.2) */}
      <group position={[-11.45, 0, -30.2]}>
        <mesh position={[0, 1.05, 0]} castShadow={shadowsEnabled}>
          <boxGeometry args={[0.56, 2.1, 3.8]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.45} />
        </mesh>
        {Array.from({ length: 6 }, (_, col) =>
          [0.56, 1.54].map((ly, row) => (
            <mesh
              key={`lk-${col}-${row}`}
              position={[-0.29, ly, -1.52 + col * 0.61]}
            >
              <planeGeometry args={[0.54, 0.88]} />
              <meshStandardMaterial
                color={lockerColors[(col + row) % lockerColors.length]}
                roughness={0.42}
              />
            </mesh>
          ))
        )}
      </group>

      {/* Cây Nước Uống Nóng Lạnh + Bộ 3 Thùng Rác Phân Loại Tái Chế + Thảm Chùi Chân Cửa Học Viện */}
      <group position={[-11.55, 0, -11.2]}>
        <mesh position={[0, 0.62, 0]} castShadow={shadowsEnabled}>
          <boxGeometry args={[0.48, 1.24, 0.48]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.48, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.5, 14]} />
          <meshStandardMaterial
            color="#38BDF8"
            transparent
            opacity={0.72}
            roughness={0.15}
          />
        </mesh>
      </group>
      {[
        [-13.2, "#22C55E"],
        [-12.65, "#F59E0B"],
        [-12.1, "#0EA5E9"],
      ].map(([bx, bcol], bi) => (
        <group key={`bin-${bi}`} position={[bx as number, 0, -9.45]}>
          <mesh position={[0, 0.34, 0]}>
            <cylinderGeometry args={[0.2, 0.17, 0.68, 12]} />
            <meshStandardMaterial color="#334155" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.7, 0]}>
            <cylinderGeometry args={[0.21, 0.21, 0.1, 12]} />
            <meshStandardMaterial color={bcol as string} roughness={0.4} />
          </mesh>
        </group>
      ))}
      <mesh position={[-24.0, 0.048, -9.85]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.8, 1.35]} />
        <meshStandardMaterial color="#2B8A9C" roughness={0.9} />
      </mesh>

      {/* 4 Trụ Cột Kiến Trúc Góc cho Tòa Cyber Arcade (x ∈ [9..33], z ∈ [-36.2..-16.2]) */}
      {[
        [9.05, -36.15],
        [32.95, -36.15],
        [9.05, -16.25],
        [32.95, -16.25],
      ].map(([cx, cz], ci) => (
        <mesh key={`arc-pil-${ci}`} position={[cx, 1.9, cz]}>
          <boxGeometry args={[0.64, 3.8, 0.64]} />
          <meshStandardMaterial color="#1E293B" roughness={0.45} />
        </mesh>
      ))}

      {/* --- 3. CHI TIẾT ĐƯỜNG PHỐ ĐỜI THƯỜNG (TRỤ CỨU HỎA ĐỎ · HỘP THƯ BƯU ĐIỆN · GHẾ BĂNG VỈA HÈ) --- */}
      {[
        [-10.2, -5.8],
        [10.2, 5.8],
        [43.2, -39.5],
        [-55.2, -39.5],
      ].map(([hx, hz], hi) => (
        <group key={`hydrant-${hi}`} position={[hx, 0, hz]}>
          <mesh position={[0, 0.34, 0]} castShadow={shadowsEnabled}>
            <cylinderGeometry args={[0.16, 0.2, 0.68, 10]} />
            <meshStandardMaterial color="#DC2626" roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.72, 0]}>
            <sphereGeometry args={[0.16, 10, 10]} />
            <meshStandardMaterial color="#EF4444" roughness={0.38} />
          </mesh>
          <mesh position={[0, 0.44, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.07, 0.07, 0.44, 8]} />
            <meshStandardMaterial color="#FACC15" metalness={0.5} />
          </mesh>
        </group>
      ))}

      {/* 2 Hộp Thư Bưu Điện Vàng - Đỏ thân thuộc */}
      {[
        [-19.2, -6.1, "#F59E0B"],
        [59.5, -39.5, "#EF4444"],
      ].map(([mx, mz, mcol], mi) => (
        <group key={`postbox-${mi}`} position={[mx as number, 0, mz as number]}>
          <mesh position={[0, 0.58, 0]} castShadow={shadowsEnabled}>
            <cylinderGeometry args={[0.26, 0.26, 1.16, 12]} />
            <meshStandardMaterial color={mcol as string} roughness={0.42} />
          </mesh>
          <mesh position={[0, 1.2, 0]}>
            <sphereGeometry args={[0.28, 12, 10]} />
            <meshStandardMaterial color={mcol as string} roughness={0.38} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * 🧱 Tường Kiến Trúc Cutaway Tương Phản Cao (chuẩn góc nhìn Isometric 43° kiểu The Sims / Play Together):
 * - Chân tường đá Granite tối (`#0F172A`) + Thân tường màu ấm/đậm tách biệt hoàn toàn với mặt sàn và mặt đường
 * - Dầm mũ tường trên cùng bản rộng `0.56m` màu Than Đậm (`#0F172A`) + chỉ viền màu nhấn giúp mắt người chơi nhận diện 100% đâu là tường chắn!
 */
function HighContrastCutawayWall3D({
  x,
  z,
  length,
  axis,
  solidHeight = 2.25,
  totalHeight = 3.55,
  wallHex,
  wainscotHex,
  capHex = "#0F172A",
  accentHex,
  glassHex = "#BAE6FD",
  shadowsEnabled,
}: {
  x: number;
  z: number;
  length: number;
  axis: "x" | "z";
  solidHeight?: number;
  totalHeight?: number;
  wallHex: string;
  wainscotHex: string;
  capHex?: string;
  accentHex: string;
  glassHex?: string;
  shadowsEnabled: boolean;
}) {
  const rotY = axis === "x" ? 0 : Math.PI / 2;
  const hasUpperGlass = totalHeight > solidHeight + 0.35;
  const glassH = Math.max(0.4, totalHeight - solidHeight - 0.22);
  const mullionCount = Math.max(2, Math.round(length / 4.4) + 1);

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* Phào chân tường đá Granite đen tạo viền ranh giới sắc nét dưới mặt sàn */}
      <mesh position={[0, 0.12, 0]} raycast={() => null}>
        <boxGeometry args={[length + 0.08, 0.24, 0.56]} />
        <meshStandardMaterial color={capHex} roughness={0.55} />
      </mesh>
      {/* Thân tường đặc kiến trúc */}
      <mesh
        position={[0, 0.24 + (solidHeight - 0.24) / 2, 0]}
        castShadow={shadowsEnabled}
        raycast={() => null}
      >
        <boxGeometry args={[length, Math.max(0.3, solidHeight - 0.24), 0.44]} />
        <meshStandardMaterial color={wallHex} roughness={0.58} />
      </mesh>
      {/* Nẹp ốp lam trang trí giữa thân tường */}
      {solidHeight >= 1.4 && (
        <mesh position={[0, 0.92, 0]} raycast={() => null}>
          <boxGeometry args={[length + 0.04, 0.12, 0.48]} />
          <meshStandardMaterial color={wainscotHex} roughness={0.48} />
        </mesh>
      )}
      {/* Chỉ viền màu nhận diện tòa nhà + Dầm mũ tường trên cùng bản rộng 0.58m cực rõ từ trên cao! */}
      <mesh position={[0, solidHeight + 0.03, 0]} raycast={() => null}>
        <boxGeometry args={[length + 0.1, 0.07, 0.54]} />
        <meshStandardMaterial
          color={accentHex}
          emissive={accentHex}
          emissiveIntensity={0.35}
          roughness={0.35}
        />
      </mesh>
      <mesh position={[0, solidHeight + 0.14, 0]} raycast={() => null}>
        <boxGeometry args={[length + 0.14, 0.18, 0.58]} />
        <meshStandardMaterial color={capHex} roughness={0.38} metalness={0.2} />
      </mesh>

      {/* Khung kính thoáng phía trên (nếu là tường Bắc / Đông / Tây) */}
      {hasUpperGlass && (
        <>
          <mesh
            position={[0, solidHeight + 0.23 + glassH / 2, 0]}
            raycast={() => null}
          >
            <boxGeometry args={[Math.max(0.2, length - 0.16), glassH, 0.08]} />
            <meshStandardMaterial
              color={glassHex}
              transparent
              opacity={0.22}
              depthWrite={false}
              roughness={0.14}
            />
          </mesh>
          {Array.from({ length: mullionCount }, (_, idx) => {
            const ratio =
              mullionCount <= 1 ? 0.5 : idx / Math.max(1, mullionCount - 1);
            const mx = -length / 2 + ratio * length;
            return (
              <mesh
                key={idx}
                position={[mx, totalHeight / 2, 0]}
                raycast={() => null}
              >
                <boxGeometry args={[0.2, totalHeight, 0.48]} />
                <meshStandardMaterial color={capHex} roughness={0.42} />
              </mesh>
            );
          })}
          <mesh position={[0, totalHeight - 0.08, 0]} raycast={() => null}>
            <boxGeometry args={[length + 0.16, 0.2, 0.56]} />
            <meshStandardMaterial color={capHex} roughness={0.38} />
          </mesh>
        </>
      )}
    </group>
  );
}

/**
 * 🚪 Cổng Kính Cảm Biến Tự Động & Thảm Đón Khách Phát Sáng Rõ Ràng (nhìn thấy ngay lối ra/vào từ mọi hướng!):
 * - Khung trụ cổng đôi màu tối + đèn LED xanh cảm biến + 2 cánh cửa kính tự trượt mở khi lại gần
 * - Thảm chào mừng viền vàng trải xuyên qua ngưỡng cửa kèm vạch hướng dẫn lối đi
 */
function AutomaticPortalEntrance3D({
  portal,
  selfPosRef,
  primaryHex,
  carpetHex,
  canopy = false,
  bannerTitle,
  shadowsEnabled,
}: {
  portal: BuildingDoorPortalDef;
  selfPosRef: MutableRefObject<{ x: number; y: number; z: number }>;
  primaryHex: string;
  carpetHex: string;
  canopy?: boolean;
  bannerTitle?: string;
  shadowsEnabled: boolean;
}) {
  const leftDoorRef = useRef<THREE.Mesh>(null);
  const rightDoorRef = useRef<THREE.Mesh>(null);
  const sensorBarMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const halfW = portal.width / 2;
  const leafW = portal.width * 0.46;
  const closedOffset = leafW * 0.52;

  useFrame(() => {
    const p = selfPosRef.current;
    const dist = Math.hypot(p.x - portal.doorX, p.z - portal.doorZ);
    const isNear = dist < 6.4 && p.y < 3.2;
    const slide = isNear ? leafW * 0.92 : 0;
    if (leftDoorRef.current && rightDoorRef.current) {
      leftDoorRef.current.position.x +=
        (-closedOffset - slide - leftDoorRef.current.position.x) * 0.18;
      rightDoorRef.current.position.x +=
        (closedOffset + slide - rightDoorRef.current.position.x) * 0.18;
    }
    if (sensorBarMatRef.current) {
      sensorBarMatRef.current.color.set(isNear ? "#22C55E" : primaryHex);
    }
  });

  const rotY = portal.axis === "x" ? 0 : Math.PI / 2;

  return (
    <group position={[portal.doorX, 0, portal.doorZ]} rotation={[0, rotY, 0]}>
      {/* Thảm Đón Khách Viền Vàng Trải Qua Ngưỡng Cửa (nhận diện lối ra/vào ngay lập tức!) */}
      <mesh
        position={[0, 0.048, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={() => null}
      >
        <planeGeometry args={[portal.width - 0.35, 3.4]} />
        <meshStandardMaterial color="#FACC15" roughness={0.62} />
      </mesh>
      <mesh
        position={[0, 0.052, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={() => null}
      >
        <planeGeometry args={[portal.width - 0.65, 3.1]} />
        <meshStandardMaterial color={carpetHex} roughness={0.72} />
      </mesh>
      {[-0.95, 0.95].map((cz, ci) => (
        <mesh
          key={ci}
          position={[0, 0.056, cz]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={() => null}
        >
          <planeGeometry args={[portal.width * 0.48, 0.16]} />
          <meshBasicMaterial color="#FEF08A" />
        </mesh>
      ))}

      {/* 2 Trụ Cổng Đá/Thép Đen + Dải LED Dọc 2 Bên Cửa */}
      {[-halfW - 0.24, halfW + 0.24].map((px, idx) => (
        <group key={idx} position={[px, 0, 0]}>
          <mesh
            position={[0, 1.9, 0]}
            castShadow={shadowsEnabled}
            raycast={() => null}
          >
            <boxGeometry args={[0.62, 3.8, 0.68]} />
            <meshStandardMaterial
              color="#0F172A"
              roughness={0.36}
              metalness={0.35}
            />
          </mesh>
          <mesh
            position={[idx === 0 ? 0.32 : -0.32, 1.8, 0]}
            raycast={() => null}
          >
            <boxGeometry args={[0.05, 3.2, 0.14]} />
            <meshStandardMaterial
              color={primaryHex}
              emissive={primaryHex}
              emissiveIntensity={0.85}
            />
          </mesh>
        </group>
      ))}

      {/* Đà Ngang Cổng Kiến Trúc & Đèn Cảm Biến Tự Động Mở */}
      <mesh
        position={[0, 3.68, 0]}
        castShadow={shadowsEnabled}
        raycast={() => null}
      >
        <boxGeometry args={[portal.width + 1.15, 0.44, 0.78]} />
        <meshStandardMaterial color="#0F172A" roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position={[0, 3.44, 0]} raycast={() => null}>
        <boxGeometry args={[portal.width * 0.78, 0.09, 0.82]} />
        <meshBasicMaterial ref={sensorBarMatRef} color={primaryHex} />
      </mesh>

      {/* 2 Cánh Cửa Kính Cảm Biến Tự Động Trượt Sang 2 Bên */}
      <mesh
        ref={leftDoorRef}
        position={[-closedOffset, 1.72, 0]}
        raycast={() => null}
      >
        <boxGeometry args={[leafW, 3.32, 0.08]} />
        <meshStandardMaterial
          color={primaryHex}
          transparent
          opacity={0.28}
          depthWrite={false}
          roughness={0.14}
        />
      </mesh>
      <mesh
        ref={rightDoorRef}
        position={[closedOffset, 1.72, 0]}
        raycast={() => null}
      >
        <boxGeometry args={[leafW, 3.32, 0.08]} />
        <meshStandardMaterial
          color={primaryHex}
          transparent
          opacity={0.28}
          depthWrite={false}
          roughness={0.14}
        />
      </mesh>

      {canopy && (
        <mesh
          position={[0, 3.92, 0.9]}
          castShadow={shadowsEnabled}
          raycast={() => null}
        >
          <boxGeometry args={[portal.width + 3.2, 0.32, 2.0]} />
          <meshStandardMaterial color={carpetHex} roughness={0.35} />
        </mesh>
      )}

      <SpritePillLabel
        position={[0, bannerTitle ? 5.25 : 4.35, canopy ? 0.85 : 0]}
        text={bannerTitle ?? portal.label}
        borderHex={primaryHex}
        scaleX={bannerTitle ? 4.6 : 3.0}
        scaleY={bannerTitle ? 0.82 : 0.64}
      />
    </group>
  );
}

/**
 * 🏙️ TÒA THÁP CAO TẦNG SKYTOWER (3 TẦNG ĐI BỘ + SÂN THƯỢNG 8.8M)
 * 🏬 TRUNG TÂM THƯƠNG MẠI 2 TẦNG CODELUMA PLAZA (THANG CUỐN + RẠP PHIM + SHOP)
 * 🏪 CỬA HÀNG TIỆN LỢI 24/7 LUMAMART & TIỆM BÁNH PHÁP MAISON BAKERY
 * Tích hợp Dynamic Isometric Floor Cutaway 60 FPS (0 React re-render!).
 */
export const CityBuildingsAndRealism3D = memo(function CityBuildingsAndRealism3D({
  shadowsEnabled,
  selfPosRef,
  onFloorClick,
  onOpenElevator,
  onOpenIndoorStore,
}: CityBuildingsAndRealism3DProps) {
  // Refs cho Dynamic Multi-Story Cutaway
  const mall2FGroupRef = useRef<THREE.Group>(null);
  const mallRoofGroupRef = useRef<THREE.Group>(null);
  const escalatorRidgesRef = useRef<(THREE.Mesh | null)[]>([]);

  const tower2FGroupRef = useRef<THREE.Group>(null);
  const tower3FGroupRef = useRef<THREE.Group>(null);
  const towerCrownGroupRef = useRef<THREE.Group>(null);
  const spireBeaconRef = useRef<THREE.Mesh>(null);

  const martRoofRef = useRef<THREE.Group>(null);

  const mallPortals = BUILDING_ENTRANCE_PORTALS.filter(
    (p) => p.zoneId === "grand_mall"
  );
  const towerPortals = BUILDING_ENTRANCE_PORTALS.filter(
    (p) => p.zoneId === "highrise_tower"
  );
  const martPortal = BUILDING_ENTRANCE_PORTALS.find(
    (p) => p.id === "portal-mart-north"
  )!;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const p = selfPosRef.current;
    const insideBuilding = detectContainingBuilding(p.x, p.z);

    // 1) Dynamic Cutaway cho Trung Tâm Thương Mại 2 Tầng:
    // - Đang ở Tầng 1 trong TTTM (y < 1.8): ẩn sàn Tầng 2 & Mái vòm để nhìn xuyên 100% các shop Tầng 1 & các cổng ra vào!
    // - Lên Thang cuốn / Tầng 2 (y >= 1.8): hiện đầy đủ Sàn Tầng 2 + Rạp phim CGV, chỉ ẩn Mái vòm trên đầu!
    const inMall = insideBuilding === "grand_mall";
    if (mall2FGroupRef.current) {
      mall2FGroupRef.current.visible = !inMall || p.y >= 1.75;
    }
    if (mallRoofGroupRef.current) {
      mallRoofGroupRef.current.visible = !inMall;
    }

    // 2) Dynamic Cutaway cho Tòa Tháp Cao Tầng SkyTower 3 Tầng:
    const inTower = insideBuilding === "highrise_tower";
    if (tower2FGroupRef.current) {
      tower2FGroupRef.current.visible = !inTower || p.y >= 1.85;
    }
    if (tower3FGroupRef.current) {
      tower3FGroupRef.current.visible = !inTower || p.y >= 6.15;
    }
    if (towerCrownGroupRef.current) {
      towerCrownGroupRef.current.visible = !inTower;
    }

    // 3) Dynamic Cutaway mái Cửa Hàng Tiện Lợi 24/7 khi bước vào trong
    if (martRoofRef.current) {
      martRoofRef.current.visible = insideBuilding !== "luma_mart";
    }

    // 4) Chuyển động bậc thang cuốn TTTM & đèn đỉnh tháp SkyTower
    escalatorRidgesRef.current.forEach((m, idx) => {
      if (!m) return;
      const prog = ((t * 0.35 + idx / 10) % 1 + 1) % 1;
      m.position.set(0, prog * BUILDING_FLOOR_HEIGHT_M + 0.06, -prog * 9.0);
    });

    if (spireBeaconRef.current) {
      const pulse = 0.85 + Math.sin(t * 3.5) * 0.25;
      spireBeaconRef.current.scale.setScalar(pulse);
    }
  });

  const stairStepCount = 12;

  return (
    <group>
      {/* ===================== A. HỆ THỐNG BỜ RÀO TƯỜNG & NỘI THẤT THẬT HƠN ===================== */}
      {CITY_PERIMETER_FENCE_SEGMENTS.map((seg) => (
        <ArchitecturalFenceSegment3D
          key={seg.id}
          seg={seg}
          shadowsEnabled={shadowsEnabled}
        />
      ))}
      <RealisticRoomsAndStreetDetails3D shadowsEnabled={shadowsEnabled} />

      {/* ===================== B. TRUNG TÂM THƯƠNG MẠI 2 TẦNG — CODELUMA PLAZA (x ∈ [45..85], z ∈ [-66..-42]) ===================== */}
      <group>
        {/* Vỉa hè đá Granite ngoại vi & Viền móng đá Đen tách bạch 100% ranh giới TTTM với đường phố xung quanh */}
        <mesh
          position={[65.0, 0.026, -54.0]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow={shadowsEnabled}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[44.4, 28.4]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.68} />
        </mesh>
        <mesh
          position={[65.0, 0.036, -54.0]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={() => null}
        >
          <planeGeometry args={[40.6, 24.6]} />
          <meshStandardMaterial color="#1E293B" roughness={0.55} />
        </mesh>

        {/* Sàn Đá Travertine Kem Ấm Tầng 1 TTTM (tương phản rõ với tường gạch đỏ đô & mũ tường đen!) */}
        <mesh
          position={[65.0, 0.042, -54.0]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow={shadowsEnabled}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[39.4, 23.4]} />
          <meshStandardMaterial color="#F5E6D3" roughness={0.38} metalness={0.04} />
        </mesh>

        {/* Thảm Đại Lộ Hoa Văn Hồng Ngọc nối thẳng tới cả 5 Cổng Ra/Vào (Nam · 2 Bắc · Tây · Đông) + Sàn Gỗ Sồi 3 Gian Hàng */}
        <mesh
          position={[65.0, 0.045, -54.0]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={() => null}
        >
          <planeGeometry args={[38.8, 3.2]} />
          <meshStandardMaterial color="#FCE7F3" roughness={0.5} />
        </mesh>
        <mesh
          position={[65.0, 0.046, -47.2]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={() => null}
        >
          <planeGeometry args={[4.2, 9.6]} />
          <meshStandardMaterial color="#FCE7F3" roughness={0.5} />
        </mesh>
        {[59.9, 70.1].map((nx) => (
          <mesh
            key={`n-runner-${nx}`}
            position={[nx, 0.046, -59.8]}
            rotation={[-Math.PI / 2, 0, 0]}
            raycast={() => null}
          >
            <planeGeometry args={[3.2, 11.2]} />
            <meshStandardMaterial color="#FCE7F3" roughness={0.5} />
          </mesh>
        ))}
        {/* Sàn gỗ phân khu LumaStore, Nhà sách & Boutique */}
        {[
          [51.5, -59.8, 10.6, 5.4, "#DFC39D"],
          [51.5, -47.2, 10.6, 6.2, "#DFC39D"],
          [79.2, -47.2, 9.2, 6.2, "#FBCFE8"],
        ].map(([zx, zz, zw, zd, zcol], zi) => (
          <mesh
            key={`mzone-${zi}`}
            position={[zx as number, 0.045, zz as number]}
            rotation={[-Math.PI / 2, 0, 0]}
            raycast={() => null}
          >
            <planeGeometry args={[zw as number, zd as number]} />
            <meshStandardMaterial color={zcol as string} roughness={0.55} />
          </mesh>
        ))}

        {/* Hoa văn thảm đá giếng trời sảnh trung tâm Tầng 1 + Đài Nước Pha Lê */}
        <mesh
          position={[65.0, 0.05, -52.5]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={() => null}
        >
          <ringGeometry args={[2.1, 3.8, 32]} />
          <meshStandardMaterial color="#F472B6" roughness={0.4} />
        </mesh>
        <group position={[65.0, 0, -52.5]}>
          <mesh position={[0, 0.36, 0]} castShadow={shadowsEnabled}>
            <cylinderGeometry args={[1.35, 1.5, 0.72, 20]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.74, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.18, 20]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.18} />
          </mesh>
          <mesh position={[0, 1.45, 0]}>
            <octahedronGeometry args={[0.52, 0]} />
            <meshStandardMaterial
              color="#EC4899"
              emissive="#F472B6"
              emissiveIntensity={0.65}
              roughness={0.15}
            />
          </mesh>
        </group>

        {/* --- HỆ TƯỜNG BAO CUTAWAY TƯƠNG PHẢN CAO 4 PHÍA TTTM (KHỚP 100% HỘP VA CHẠM & 5 CỔNG MỞ!) --- */}
        {/* Mặt Nam hướng về Camera: tường Cutaway thấp 0.96m có mũ tường đen #0F172A rõ nét mà không che shop bên trong */}
        <HighContrastCutawayWall3D
          x={53.4}
          z={-42.0}
          length={16.8}
          axis="x"
          solidHeight={0.96}
          totalHeight={0.96}
          wallHex="#9D174D"
          wainscotHex="#FDE68A"
          accentHex="#EC4899"
          shadowsEnabled={shadowsEnabled}
        />
        <HighContrastCutawayWall3D
          x={76.6}
          z={-42.0}
          length={16.8}
          axis="x"
          solidHeight={0.96}
          totalHeight={0.96}
          wallHex="#9D174D"
          wainscotHex="#FDE68A"
          accentHex="#EC4899"
          shadowsEnabled={shadowsEnabled}
        />

        {/* Mặt Bắc giáp Phố Xe Đồ Ăn Bờ Bắc: tường gạch Terracotta-Đỏ Đô + mũ tường đen #0F172A + 2 cổng mở rộng 5.0m! */}
        <HighContrastCutawayWall3D
          x={51.0}
          z={-66.0}
          length={12.2}
          axis="x"
          solidHeight={2.35}
          totalHeight={3.6}
          wallHex="#B84A39"
          wainscotHex="#E6CBA8"
          accentHex="#EC4899"
          shadowsEnabled={shadowsEnabled}
        />
        <HighContrastCutawayWall3D
          x={65.0}
          z={-66.0}
          length={4.6}
          axis="x"
          solidHeight={2.35}
          totalHeight={3.6}
          wallHex="#9D174D"
          wainscotHex="#E6CBA8"
          accentHex="#EC4899"
          shadowsEnabled={shadowsEnabled}
        />
        <HighContrastCutawayWall3D
          x={79.0}
          z={-66.0}
          length={12.2}
          axis="x"
          solidHeight={2.35}
          totalHeight={3.6}
          wallHex="#B84A39"
          wainscotHex="#E6CBA8"
          accentHex="#EC4899"
          shadowsEnabled={shadowsEnabled}
        />

        {/* Mặt Tây (chừa cổng Tây z ∈ [-56.6..-51.4]) & Mặt Đông (chừa cổng Đông z ∈ [-56.6..-51.4]) */}
        {[
          [-61.3, 9.2],
          [-46.7, 9.2],
        ].map(([wz, wlen], wi) => (
          <group key={`mall-ew-${wi}`}>
            <HighContrastCutawayWall3D
              x={45.0}
              z={wz}
              length={wlen}
              axis="z"
              solidHeight={2.15}
              totalHeight={3.5}
              wallHex="#B84A39"
              wainscotHex="#E6CBA8"
              accentHex="#EC4899"
              shadowsEnabled={shadowsEnabled}
            />
            <HighContrastCutawayWall3D
              x={85.0}
              z={wz}
              length={wlen}
              axis="z"
              solidHeight={2.15}
              totalHeight={3.5}
              wallHex="#B84A39"
              wainscotHex="#E6CBA8"
              accentHex="#EC4899"
              shadowsEnabled={shadowsEnabled}
            />
          </group>
        ))}

        {/* 4 Trụ Cột Góc Đá Đen Kiến Trúc TTTM */}
        {[
          [45.0, -42.0],
          [85.0, -42.0],
          [45.0, -66.0],
          [85.0, -66.0],
        ].map(([cx, cz], ci) => (
          <mesh
            key={`mall-corner-${ci}`}
            position={[cx, 2.2, cz]}
            castShadow={shadowsEnabled}
            raycast={() => null}
          >
            <boxGeometry args={[0.76, 4.4, 0.76]} />
            <meshStandardMaterial color="#0F172A" roughness={0.38} />
          </mesh>
        ))}

        {/* 5 Cổng Kính Cảm Biến Tự Động Mở & Thảm Đỏ Viền Vàng 4 Hướng (Nam · 2 Bắc · Tây · Đông) */}
        {mallPortals.map((portal) => (
          <AutomaticPortalEntrance3D
            key={portal.id}
            portal={portal}
            selfPosRef={selfPosRef}
            primaryHex="#EC4899"
            carpetHex="#9D174D"
            canopy={portal.id === "portal-mall-south"}
            bannerTitle={
              portal.id === "portal-mall-south"
                ? "🏬 TRUNG TÂM THƯƠNG MẠI CODELUMA PLAZA"
                : undefined
            }
            shadowsEnabled={shadowsEnabled}
          />
        ))}

        {/* --- 3 CỬA HÀNG TẦNG 1 TTTM --- */}
        {/* 1) 💻 LumaStore (Apple/AI Flagship, Tây-Bắc Tầng 1: x = 51.5, z = -59.5) */}
        <group
          position={[51.5, 0, -59.5]}
          onClick={(e) => {
            e.stopPropagation();
            onOpenIndoorStore("mall-lumastore");
          }}
        >
          {[-2.2, 2.2].map((tx, ti) => (
            <group key={ti} position={[tx, 0, 0]}>
              <mesh position={[0, 0.45, 0]} castShadow={shadowsEnabled}>
                <boxGeometry args={[3.2, 0.9, 1.35]} />
                <meshStandardMaterial color="#E6CBA8" roughness={0.48} />
              </mesh>
              {[-0.85, 0, 0.85].map((lx, li) => (
                <mesh key={li} position={[lx, 1.02, 0]}>
                  <boxGeometry args={[0.52, 0.34, 0.38]} />
                  <meshStandardMaterial
                    color="#38BDF8"
                    emissive="#0284C7"
                    emissiveIntensity={0.6}
                  />
                </mesh>
              ))}
            </group>
          ))}
          <SpritePillLabel
            position={[0, 2.45, -1.2]}
            text="💻 LumaStore · Laptop & Robot AI"
            subtext="[E / Click] Trải nghiệm miễn phí Laptop & Robot 3D"
            borderHex="#38BDF8"
            scaleX={3.3}
          />
        </group>

        {/* 2) 📚 Nhà Sách Tri Thức & Gacha Manga (Tây-Nam Tầng 1: x = 51.5, z = -46.8) */}
        <group
          position={[51.5, 0, -46.8]}
          onClick={(e) => {
            e.stopPropagation();
            onOpenIndoorStore("mall-bookstore");
          }}
        >
          {[-2.2, 0, 2.2].map((bx, bi) => (
            <mesh
              key={bi}
              position={[bx, 1.05, -1.2]}
              castShadow={shadowsEnabled}
            >
              <boxGeometry args={[1.8, 2.1, 0.55]} />
              <meshStandardMaterial color="#8B5E3C" roughness={0.62} />
            </mesh>
          ))}
          <mesh position={[0, 0.44, 0.6]}>
            <boxGeometry args={[3.4, 0.88, 1.2]} />
            <meshStandardMaterial color="#10B981" roughness={0.5} />
          </mesh>
          <SpritePillLabel
            position={[0, 2.5, 0]}
            text="📚 Nhà Sách Tri Thức & Truyện Tranh"
            subtext="[E / Click] Đọc sách Thuật toán & nhận Vịt Vàng Debug"
            borderHex="#10B981"
            scaleX={3.3}
          />
        </group>

        {/* 3) 👗 CodeStyle Boutique — Thời Trang & Sneaker (Đông-Nam Tầng 1: x = 78.5, z = -47.2) */}
        <group
          position={[78.5, 0, -47.2]}
          onClick={(e) => {
            e.stopPropagation();
            onOpenIndoorStore("mall-fashion");
          }}
        >
          {/* Bục trưng bày 3 Ma-nơ-canh thời trang */}
          <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[2.1, 2.3, 0.32, 20]} />
            <meshStandardMaterial color="#FCE7F3" roughness={0.4} />
          </mesh>
          {[
            [-1.1, "#EC4899"],
            [0, "#38BDF8"],
            [1.1, "#F59E0B"],
          ].map(([mx, mcol], mi) => (
            <group key={mi} position={[mx as number, 0.32, 0]}>
              <mesh position={[0, 0.55, 0]}>
                <capsuleGeometry args={[0.22, 0.55, 6, 10]} />
                <meshStandardMaterial color={mcol as string} roughness={0.38} />
              </mesh>
              <mesh position={[0, 1.15, 0]}>
                <sphereGeometry args={[0.17, 10, 10]} />
                <meshStandardMaterial color="#FDE68A" />
              </mesh>
            </group>
          ))}
          <SpritePillLabel
            position={[0, 2.5, 0]}
            text="👗 CodeStyle Boutique · Thời Trang 3D"
            subtext="[E / Click] Mở Xưởng Thử Đồ & Đổi Trang Phục Avatar!"
            borderHex="#EC4899"
            scaleX={3.4}
          />
        </group>

        {/* --- 🆙 THANG CUỐN ĐÔI 3D PHÁT SÁNG (ĐI BỘ LÊN TẦNG 2: x ∈ [73.4..77.4], z: -51.5 -> -60.5) --- */}
        <group position={[75.4, 0, -51.5]}>
          {/* Dầm dốc thang cuốn bấm chuột đi lên được (nghiêng atan2(4.4, 9.0) = 0.4547 rad) */}
          <mesh
            position={[0, 2.2, -4.5]}
            rotation={[Math.atan2(BUILDING_FLOOR_HEIGHT_M, 9.0), 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <boxGeometry args={[4.1, 0.28, 10.02]} />
            <meshStandardMaterial color="#334155" metalness={0.55} roughness={0.35} />
          </mesh>
          {/* Vách ngăn giữa làn Lên & làn Xuống + 2 Tay vịn kính đèn LED xanh ngọc */}
          {[-2.05, 0, 2.05].map((hx, hi) => (
            <mesh
              key={hi}
              position={[hx, 2.72, -4.5]}
              rotation={[Math.atan2(BUILDING_FLOOR_HEIGHT_M, 9.0), 0, 0]}
            >
              <boxGeometry args={[0.12, 0.85, 10.1]} />
              <meshStandardMaterial
                color={hi === 1 ? "#38BDF8" : "#F472B6"}
                emissive={hi === 1 ? "#0284C7" : "#DB2777"}
                emissiveIntensity={0.45}
                transparent
                opacity={0.55}
              />
            </mesh>
          ))}
          {/* Các bậc thang cuốn chạy động mượt mà */}
          {Array.from({ length: 10 }, (_, idx) => (
            <mesh
              key={idx}
              ref={(el) => {
                escalatorRidgesRef.current[idx] = el;
              }}
              position={[1.0, 0.1, 0]}
            >
              <boxGeometry args={[1.8, 0.08, 0.36]} />
              <meshStandardMaterial color="#FACC15" metalness={0.4} />
            </mesh>
          ))}
          <SpritePillLabel
            position={[0, 1.9, 0.4]}
            text="🆙 Thang Cuốn Đôi Lên Tầng 2"
            subtext="Đi bộ thẳng lên Rạp Chiếu Phim & Sky Boba (+4.4m)!"
            borderHex="#38BDF8"
            scaleX={3.2}
          />
        </group>

        {/* --- 🛗 THANG MÁY KÍNH TOÀN CẢNH TTTM (x = 65.0, z = -63.6) --- */}
        <group
          position={[65.0, 0, -63.6]}
          onClick={(e) => {
            e.stopPropagation();
            onOpenElevator("elevator-mall");
          }}
        >
          <mesh position={[0, 4.4, 0]}>
            <boxGeometry args={[3.2, 8.8, 2.4]} />
            <meshStandardMaterial
              color="#38BDF8"
              transparent
              opacity={0.26}
              depthWrite={false}
            />
          </mesh>
          {[-1.55, 1.55].map((px) => (
            <mesh key={px} position={[px, 4.4, 1.15]}>
              <boxGeometry args={[0.16, 8.8, 0.16]} />
              <meshStandardMaterial color="#EC4899" metalness={0.5} />
            </mesh>
          ))}
          <SpritePillLabel
            position={[0, 2.4, 1.5]}
            text="🛗 Thang Máy Kính TTTM"
            subtext="[E / Click] Chọn Tầng 1 · Tầng 2 Rạp Phim"
            borderHex="#EC4899"
            scaleX={2.9}
          />
        </group>

        {/* --- TẦNG 2 TRUNG TÂM THƯƠNG MẠI (y = 4.4m — TỰ ĐỘNG CUTAWAY KHI ĐỨNG Ở TẦNG 1!) --- */}
        <group ref={mall2FGroupRef} position={[0, BUILDING_FLOOR_HEIGHT_M, 0]}>
          {/* 1) Hành lang Bắc Tầng 2 (x ∈ [45.2..84.8], z ∈ [-65.8..-60.5]) */}
          <mesh
            position={[65.0, 0, -63.15]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <boxGeometry args={[39.6, 0.26, 5.3]} />
            <meshStandardMaterial color="#F5EFE6" roughness={0.45} />
          </mesh>
          {/* 2) Cánh Tây Tầng 2 — Rạp Chiếu Phim CGV CodeLuma (x ∈ [45.2..58.6], z ∈ [-60.5..-42.2]) */}
          <mesh
            position={[51.9, 0, -51.35]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <boxGeometry args={[13.4, 0.26, 18.3]} />
            <meshStandardMaterial color="#EDE0D4" roughness={0.48} />
          </mesh>
          {/* 3) Cánh Đông Tầng 2 — Khu Sky Boba Ngắm Giếng Trời (x ∈ [77.7..84.8], z ∈ [-60.5..-42.2]) */}
          <mesh
            position={[81.25, 0, -51.35]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <boxGeometry args={[7.1, 0.26, 18.3]} />
            <meshStandardMaterial color="#F5EFE6" roughness={0.45} />
          </mesh>

          {/* Lan can kính cường lực + Tay vịn thép Đen bảo vệ Giếng trời & Chu vi 4 phía Tầng 2 TTTM */}
          <mesh position={[58.6, 0.62, -51.35]} raycast={() => null}>
            <boxGeometry args={[0.1, 1.05, 18.2]} />
            <meshStandardMaterial
              color="#7DD3FC"
              transparent
              opacity={0.38}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[58.6, 1.16, -51.35]} raycast={() => null}>
            <boxGeometry args={[0.2, 0.12, 18.3]} />
            <meshStandardMaterial color="#0F172A" roughness={0.35} />
          </mesh>
          <mesh position={[65.9, 0.62, -60.45]} raycast={() => null}>
            <boxGeometry args={[14.7, 1.05, 0.1]} />
            <meshStandardMaterial
              color="#7DD3FC"
              transparent
              opacity={0.38}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[65.9, 1.16, -60.45]} raycast={() => null}>
            <boxGeometry args={[14.8, 0.12, 0.2]} />
            <meshStandardMaterial color="#0F172A" roughness={0.35} />
          </mesh>
          {/* Tường bao thấp & tay vịn 4 mặt ngoài Tầng 2 TTTM */}
          {[
            [65.0, -65.8, 39.8, 0.36],
            [51.9, -42.2, 13.6, 0.36],
            [81.25, -42.2, 7.3, 0.36],
            [45.1, -54.0, 0.36, 23.8],
            [84.9, -54.0, 0.36, 23.8],
          ].map(([bx, bz, bw, bd], bi) => (
            <group key={`m2f-rim-${bi}`} position={[bx, 0, bz]}>
              <mesh position={[0, 0.56, 0]} raycast={() => null}>
                <boxGeometry args={[bw, 0.92, bd]} />
                <meshStandardMaterial color="#9D174D" roughness={0.5} />
              </mesh>
              <mesh position={[0, 1.08, 0]} raycast={() => null}>
                <boxGeometry args={[bw + 0.08, 0.16, bd + 0.08]} />
                <meshStandardMaterial color="#0F172A" roughness={0.35} />
              </mesh>
            </group>
          ))}

          {/* Màn Chiếu Phim LED Rộng & 3 Ghế Đôi VIP Đỏ trên Tầng 2! */}
          <group
            position={[51.2, 0.14, -58.8]}
            onClick={(e) => {
              e.stopPropagation();
              onOpenIndoorStore("mall-cinema");
            }}
          >
            <mesh position={[0, 1.75, 0]}>
              <boxGeometry args={[8.6, 3.3, 0.22]} />
              <meshStandardMaterial color="#0F172A" />
            </mesh>
            <mesh position={[0, 1.75, 0.13]}>
              <planeGeometry args={[8.1, 2.9]} />
              <meshStandardMaterial
                color="#38BDF8"
                emissive="#1D4ED8"
                emissiveIntensity={0.85}
              />
            </mesh>
            <SpritePillLabel
              position={[0, 3.7, 0.3]}
              text="🍿 Rạp Chiếu Phim CGV CodeLuma (Tầng 2)"
              subtext="[E / Click] Nhận Trà Sữa & Ngồi ghế VIP xem phim!"
              borderHex="#F59E0B"
              scaleX={3.5}
            />
          </group>
          {[49.0, 51.2, 53.4].map((sx, si) => (
            <group key={`cseat-${si}`} position={[sx, 0.14, -53.2]}>
              <mesh position={[0, 0.28, 0]}>
                <boxGeometry args={[1.15, 0.42, 0.85]} />
                <meshStandardMaterial color="#DC2626" roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.66, 0.34]}>
                <boxGeometry args={[1.15, 0.64, 0.18]} />
                <meshStandardMaterial color="#B91C1C" roughness={0.55} />
              </mesh>
            </group>
          ))}

          {/* Bảng gọi Thang máy trên Tầng 2 TTTM */}
          <SpritePillLabel
            position={[65.0, 2.2, -62.0]}
            text="🛗 Thang Máy Tầng 2 (2F)"
            subtext="[E / Click] Xuống Sảnh Mua Sắm Tầng 1"
            borderHex="#EC4899"
            scaleX={2.7}
          />
        </group>

        {/* Mái Vòm Kính Giếng Trời TTTM (tự động ẩn khi bước vào bên trong TTTM) */}
        <group ref={mallRoofGroupRef} position={[65.0, 8.8, -54.0]}>
          <mesh raycast={() => null}>
            <boxGeometry args={[40.4, 0.38, 24.4]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.9, 0]} raycast={() => null}>
            <cylinderGeometry args={[6.5, 8.4, 1.5, 18]} />
            <meshStandardMaterial
              color="#7DD3FC"
              transparent
              opacity={0.42}
              roughness={0.15}
              metalness={0.2}
            />
          </mesh>
        </group>
      </group>

      {/* ===================== C. TÒA THÁP CAO TẦNG 3 TẦNG — CODELUMA SKYTOWER (x ∈ [-85..-57], z ∈ [-66..-42]) ===================== */}
      <group>
        {/* Thềm Đá Granite & Viền Móng Đá Đen SkyTower tách bạch ranh giới rõ nét */}
        <mesh
          position={[-71.0, 0.03, -54.0]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow={shadowsEnabled}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[31.8, 28.2]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.6} />
        </mesh>
        <mesh
          position={[-71.0, 0.038, -54.0]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={() => null}
        >
          <planeGeometry args={[28.6, 24.6]} />
          <meshStandardMaterial color="#0F172A" roughness={0.5} />
        </mesh>
        <mesh
          position={[-71.0, 0.045, -54.0]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow={shadowsEnabled}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[27.4, 23.4]} />
          <meshStandardMaterial color="#F1F5F9" roughness={0.34} metalness={0.06} />
        </mesh>
        {/* Thảm Đại Sảnh Xanh Sapphire dẫn tới cả 3 Cổng (Nam · Bắc · Đông) */}
        <mesh
          position={[-71.0, 0.048, -47.2]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={() => null}
        >
          <planeGeometry args={[3.8, 9.4]} />
          <meshStandardMaterial color="#DBEAFE" roughness={0.5} />
        </mesh>
        <mesh
          position={[-65.6, 0.048, -59.5]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={() => null}
        >
          <planeGeometry args={[3.4, 11.8]} />
          <meshStandardMaterial color="#DBEAFE" roughness={0.5} />
        </mesh>
        <mesh
          position={[-63.8, 0.048, -54.0]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={() => null}
        >
          <planeGeometry args={[12.4, 3.2]} />
          <meshStandardMaterial color="#DBEAFE" roughness={0.5} />
        </mesh>

        {/* 4 Cột Trụ Thép Cao Tầng 4 Góc Chạy Xuyên Từ Mặt Đất Lên Tầng Thượng (8.8m) */}
        {[
          [-84.9, -42.0],
          [-57.1, -42.0],
          [-84.9, -66.0],
          [-57.1, -66.0],
        ].map(([cx, cz], ci) => (
          <mesh
            key={`tw-col-${ci}`}
            position={[cx, 4.5, cz]}
            castShadow={shadowsEnabled}
            raycast={() => null}
          >
            <boxGeometry args={[0.78, 9.0, 0.78]} />
            <meshStandardMaterial
              color="#0F172A"
              metalness={0.55}
              roughness={0.3}
            />
          </mesh>
        ))}

        {/* Tường Bao Kiến Trúc Cutaway 4 Phía Tầng 1 SkyTower (khớp 100% hộp va chạm & 3 Cổng Nam · Bắc · Đông!) */}
        <HighContrastCutawayWall3D
          x={-79.4}
          z={-42.0}
          length={10.8}
          axis="x"
          solidHeight={0.96}
          totalHeight={0.96}
          wallHex="#1E293B"
          wainscotHex="#38BDF8"
          accentHex="#0EA5E9"
          shadowsEnabled={shadowsEnabled}
        />
        <HighContrastCutawayWall3D
          x={-62.6}
          z={-42.0}
          length={10.8}
          axis="x"
          solidHeight={0.96}
          totalHeight={0.96}
          wallHex="#1E293B"
          wainscotHex="#38BDF8"
          accentHex="#0EA5E9"
          shadowsEnabled={shadowsEnabled}
        />
        <HighContrastCutawayWall3D
          x={-76.6}
          z={-66.0}
          length={16.4}
          axis="x"
          solidHeight={2.35}
          totalHeight={3.65}
          wallHex="#1E293B"
          wainscotHex="#64748B"
          accentHex="#0EA5E9"
          shadowsEnabled={shadowsEnabled}
        />
        <HighContrastCutawayWall3D
          x={-60.0}
          z={-66.0}
          length={5.6}
          axis="x"
          solidHeight={2.35}
          totalHeight={3.65}
          wallHex="#1E293B"
          wainscotHex="#64748B"
          accentHex="#0EA5E9"
          shadowsEnabled={shadowsEnabled}
        />
        <HighContrastCutawayWall3D
          x={-85.0}
          z={-54.0}
          length={23.6}
          axis="z"
          solidHeight={2.15}
          totalHeight={3.55}
          wallHex="#1E293B"
          wainscotHex="#64748B"
          accentHex="#0EA5E9"
          shadowsEnabled={shadowsEnabled}
        />
        {[
          [-61.3, 9.2],
          [-46.7, 9.2],
        ].map(([ez, elen], ei) => (
          <HighContrastCutawayWall3D
            key={`tw-e1-${ei}`}
            x={-57.0}
            z={ez}
            length={elen}
            axis="z"
            solidHeight={2.15}
            totalHeight={3.55}
            wallHex="#1E293B"
            wainscotHex="#64748B"
            accentHex="#0EA5E9"
            shadowsEnabled={shadowsEnabled}
          />
        ))}

        {/* 3 Cổng Kính Cảm Biến Tự Động Sảnh Tầng 1 SkyTower (Nam · Bắc · Đông) */}
        {towerPortals.map((portal) => (
          <AutomaticPortalEntrance3D
            key={portal.id}
            portal={portal}
            selfPosRef={selfPosRef}
            primaryHex="#0EA5E9"
            carpetHex="#0369A1"
            canopy={portal.id === "portal-tower-south"}
            bannerTitle={
              portal.id === "portal-tower-south"
                ? "🏙️ TÒA THÁP CAO TẦNG CODELUMA SKYTOWER"
                : undefined
            }
            shadowsEnabled={shadowsEnabled}
          />
        ))}

        {/* Nội thất Tầng 1 SkyTower: Quầy Lễ Tân Đá Cẩm Thạch & Bộ Sofa Tiếp Khách */}
        <group position={[-71.0, 0, -52.5]}>
          <mesh position={[0, 0.56, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[5.2, 1.12, 1.25]} />
            <meshStandardMaterial color="#0F172A" roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.15, 0]}>
            <boxGeometry args={[5.4, 0.08, 1.35]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.25} />
          </mesh>
          <SpritePillLabel
            position={[0, 2.25, 0]}
            text="🛎️ Đại Sảnh Lễ Tân SkyTower (Tầng 1)"
            subtext="Đi Cầu thang bên trái hoặc Thang máy kính phía sau để lên tầng!"
            borderHex="#38BDF8"
            scaleX={3.6}
          />
        </group>

        {/* 🪜 CẦU THANG BỘ ĐỢT 1 (Tầng 1 -> Tầng 2: x ∈ [-83.8..-80.2], z: -49.5 -> -59.5) */}
        <group position={[-82.0, 0, -49.5]}>
          <mesh
            position={[0, 2.2, -5.0]}
            rotation={[Math.atan2(BUILDING_FLOOR_HEIGHT_M, 10.0), 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <boxGeometry args={[3.6, 0.24, 10.92]} />
            <meshStandardMaterial color="#94A3B8" roughness={0.5} />
          </mesh>
          {Array.from({ length: stairStepCount }, (_, idx) => {
            const ratio = (idx + 0.5) / stairStepCount;
            return (
              <mesh
                key={idx}
                position={[
                  0,
                  ratio * BUILDING_FLOOR_HEIGHT_M,
                  -ratio * 10.0,
                ]}
                raycast={() => null}
              >
                <boxGeometry args={[3.5, 0.14, 0.72]} />
                <meshStandardMaterial color="#E2E8F0" roughness={0.45} />
              </mesh>
            );
          })}
          <SpritePillLabel
            position={[0, 1.8, 0.5]}
            text="🪜 Cầu Thang Lên Tầng 2"
            subtext="Đi bộ lên Văn Phòng Startup (+4.4m)"
            borderHex="#0EA5E9"
            scaleX={2.8}
          />
        </group>

        {/* 🛗 THANG MÁY KÍNH SIÊU TỐC SKYTOWER (Chạy xuyên 3 Tầng tại x = -71.0, z = -63.6) */}
        <group
          position={[-71.0, 0, -63.6]}
          onClick={(e) => {
            e.stopPropagation();
            onOpenElevator("elevator-skytower");
          }}
        >
          <mesh position={[0, 6.6, 0]}>
            <boxGeometry args={[3.4, 13.2, 2.4]} />
            <meshStandardMaterial
              color="#38BDF8"
              transparent
              opacity={0.28}
              depthWrite={false}
            />
          </mesh>
          {[-1.65, 1.65].map((px) => (
            <mesh key={px} position={[px, 6.6, 1.15]}>
              <boxGeometry args={[0.18, 13.2, 0.18]} />
              <meshStandardMaterial color="#0284C7" metalness={0.6} />
            </mesh>
          ))}
          <SpritePillLabel
            position={[0, 2.4, 1.5]}
            text="🛗 Thang Máy Kính SkyTower"
            subtext="[E / Click] Chọn Tầng 1 · Tầng 2 · Sân Thượng 3F"
            borderHex="#0EA5E9"
            scaleX={3.1}
          />
        </group>

        {/* --- TẦNG 2 SKYTOWER: VĂN PHÒNG STARTUP CÔNG NGHỆ (y = 4.4m) --- */}
        <group ref={tower2FGroupRef} position={[0, BUILDING_FLOOR_HEIGHT_M, 0]}>
          {/* Mặt sàn Tầng 2 chừa đúng ô giếng Cầu thang Đợt 1 (x ∈ [-83.9..-80.1], z ∈ [-59.5..-49.5]) */}
          <mesh
            position={[-68.6, 0, -54.0]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <boxGeometry args={[22.8, 0.26, 23.6]} />
            <meshStandardMaterial color="#EADBC6" roughness={0.52} />
          </mesh>
          <mesh
            position={[-82.4, 0, -62.65]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <boxGeometry args={[4.8, 0.26, 6.3]} />
            <meshStandardMaterial color="#EADBC6" roughness={0.52} />
          </mesh>
          <mesh
            position={[-82.4, 0, -45.85]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <boxGeometry args={[4.8, 0.26, 7.3]} />
            <meshStandardMaterial color="#EADBC6" roughness={0.52} />
          </mesh>

          {/* Tường lan can Cutaway + Kính Curtain-Wall bao quanh 4 phía Tầng 2 SkyTower */}
          {[
            [-71.0, -42.1, 27.8, 0.34],
            [-71.0, -65.9, 27.8, 0.34],
            [-84.9, -54.0, 0.34, 23.8],
            [-57.1, -54.0, 0.34, 23.8],
          ].map(([bx, bz, bw, bd], bi) => (
            <group key={`tw2-rim-${bi}`} position={[bx, 0, bz]}>
              <mesh position={[0, 0.52, 0]} raycast={() => null}>
                <boxGeometry args={[bw, 0.84, bd]} />
                <meshStandardMaterial color="#1E293B" roughness={0.45} />
              </mesh>
              <mesh position={[0, 1.0, 0]} raycast={() => null}>
                <boxGeometry args={[bw + 0.08, 0.14, bd + 0.08]} />
                <meshStandardMaterial color="#0F172A" roughness={0.35} />
              </mesh>
            </group>
          ))}
          <mesh position={[-71.0, 2.2, -42.1]} raycast={() => null}>
            <boxGeometry args={[27.6, 2.2, 0.08]} />
            <meshStandardMaterial
              color="#7DD3FC"
              transparent
              opacity={0.18}
              depthWrite={false}
            />
          </mesh>

          {/* Bàn Lập Trình Startup Mở VS Code Ngay Trên Tầng 2 (-71, -51.5) */}
          <group
            position={[-71.0, 0.14, -51.5]}
            onClick={(e) => {
              e.stopPropagation();
              onOpenIndoorStore("skytower-coworking");
            }}
          >
            <mesh position={[0, 0.42, 0]} castShadow={shadowsEnabled}>
              <boxGeometry args={[8.4, 0.84, 1.8]} />
              <meshStandardMaterial color="#1E293B" roughness={0.4} />
            </mesh>
            {[-2.8, 0, 2.8].map((mx, mi) => (
              <mesh key={mi} position={[mx, 1.15, 0]}>
                <boxGeometry args={[1.45, 0.82, 0.08]} />
                <meshStandardMaterial
                  color="#38BDF8"
                  emissive="#0284C7"
                  emissiveIntensity={0.75}
                />
              </mesh>
            ))}
            <SpritePillLabel
              position={[0, 2.35, 0]}
              text="💻 Văn Phòng Startup AI · Tầng 2 (+4.4m)"
              subtext="[E / Click] Mở VS Code IDE lập trình từ trên cao ốc!"
              borderHex="#0EA5E9"
              scaleX={3.5}
            />
          </group>

          {/* 🪜 CẦU THANG BỘ ĐỢT 2 (Tầng 2 -> Sân Thượng Tầng 3: x ∈ [-61.4..-57.8], z: -49.5 -> -59.5) */}
          <group position={[-59.6, 0, -49.5]}>
            <mesh
              position={[0, 2.2, -5.0]}
              rotation={[Math.atan2(BUILDING_FLOOR_HEIGHT_M, 10.0), 0, 0]}
              onClick={(e) => {
                e.stopPropagation();
                onFloorClick(e.point.clone());
              }}
            >
              <boxGeometry args={[3.6, 0.24, 10.92]} />
              <meshStandardMaterial color="#94A3B8" roughness={0.5} />
            </mesh>
            {Array.from({ length: stairStepCount }, (_, idx) => {
              const ratio = (idx + 0.5) / stairStepCount;
              return (
                <mesh
                  key={idx}
                  position={[
                    0,
                    ratio * BUILDING_FLOOR_HEIGHT_M,
                    -ratio * 10.0,
                  ]}
                  raycast={() => null}
                >
                  <boxGeometry args={[3.5, 0.14, 0.72]} />
                  <meshStandardMaterial color="#F8FAFC" roughness={0.45} />
                </mesh>
              );
            })}
            <SpritePillLabel
              position={[0, 1.85, 0.5]}
              text="🪜 Lên Sân Thượng Tầng 3"
              subtext="Đi bộ lên Skydeck (+8.8m)"
              borderHex="#A855F7"
              scaleX={2.7}
            />
          </group>

          <SpritePillLabel
            position={[-71.0, 2.2, -62.0]}
            text="🛗 Thang Máy Tầng 2 (2F)"
            subtext="[E / Click] Lên Sân Thượng 3F hoặc xuống 1F"
            borderHex="#0EA5E9"
            scaleX={2.8}
          />
        </group>

        {/* --- TẦNG 3 SKYTOWER: SÂN THƯỢNG SKYDECK & VƯỜN TREO 360° (y = 8.8m) --- */}
        <group
          ref={tower3FGroupRef}
          position={[0, BUILDING_FLOOR_HEIGHT_M * 2, 0]}
        >
          {/* Sàn gỗ Teak Sân thượng chừa đúng ô giếng Cầu thang Đợt 2 (x ∈ [-61.5..-57.7], z ∈ [-59.5..-49.5]) */}
          <mesh
            position={[-73.15, 0, -54.0]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <boxGeometry args={[23.3, 0.28, 23.6]} />
            <meshStandardMaterial color="#B07D52" roughness={0.62} />
          </mesh>
          <mesh
            position={[-59.35, 0, -62.65]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <boxGeometry args={[4.3, 0.28, 6.3]} />
            <meshStandardMaterial color="#B07D52" roughness={0.62} />
          </mesh>
          <mesh
            position={[-59.35, 0, -45.85]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <boxGeometry args={[4.3, 0.28, 7.3]} />
            <meshStandardMaterial color="#B07D52" roughness={0.62} />
          </mesh>

          {/* Thảm cỏ Vườn Thượng Uyển & Lan can Kính + Tay vịn Đen Toàn Cảnh 4 Phía trên độ cao 8.8m */}
          <mesh
            position={[-73.5, 0.16, -54.5]}
            rotation={[-Math.PI / 2, 0, 0]}
            raycast={() => null}
          >
            <planeGeometry args={[14.5, 11.0]} />
            <meshStandardMaterial color="#4ADE80" roughness={0.82} />
          </mesh>
          {[
            [-71.0, -42.15, 27.6, 0.14],
            [-71.0, -65.85, 27.6, 0.14],
            [-84.85, -54.0, 0.14, 23.6],
            [-57.15, -54.0, 0.14, 23.6],
          ].map(([rx, rz, rw, rd], ri) => (
            <group key={`tw3-rail-${ri}`} position={[rx, 0, rz]}>
              <mesh position={[0, 0.65, 0]} raycast={() => null}>
                <boxGeometry args={[rw, 1.05, rd]} />
                <meshStandardMaterial
                  color="#BAE6FD"
                  transparent
                  opacity={0.38}
                  depthWrite={false}
                />
              </mesh>
              <mesh position={[0, 1.2, 0]} raycast={() => null}>
                <boxGeometry args={[rw + 0.1, 0.12, rd + 0.1]} />
                <meshStandardMaterial color="#0F172A" roughness={0.35} />
              </mesh>
            </group>
          ))}

          {/* Quầy Sky Lounge & 2 Ống Nhòm Ngắm Toàn Thành Phố & Biển Đảo */}
          <group
            position={[-71.0, 0.15, -48.5]}
            onClick={(e) => {
              e.stopPropagation();
              onOpenIndoorStore("skytower-skydeck");
            }}
          >
            <mesh position={[0, 0.55, 0]} castShadow={shadowsEnabled}>
              <boxGeometry args={[4.4, 1.1, 1.2]} />
              <meshStandardMaterial color="#312E81" roughness={0.38} />
            </mesh>
            <SpritePillLabel
              position={[0, 2.45, 0]}
              text="🌇 Sân Thượng Skydeck · Tầng 3 (+8.8m)"
              subtext="[E / Click] Nhận Cacao/Mocktail ngắm toàn cảnh 18 Khu phố & Biển!"
              borderHex="#A855F7"
              scaleX={3.8}
            />
          </group>

          <SpritePillLabel
            position={[-71.0, 2.2, -62.0]}
            text="🛗 Thang Máy Sân Thượng (3F)"
            subtext="[E / Click] Đi xuống Tầng 2 hoặc Sảnh Tầng 1"
            borderHex="#A855F7"
            scaleX={2.9}
          />
        </group>

        {/* Đỉnh Tháp Kính Vương Miện & Cột Ăng-ten Phát Sáng Sky Spire (cao 18.2m!) */}
        <group ref={towerCrownGroupRef} position={[-71.0, 12.6, -63.6]}>
          <mesh raycast={() => null}>
            <boxGeometry args={[8.6, 4.2, 4.4]} />
            <meshStandardMaterial
              color="#0284C7"
              metalness={0.65}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 3.8, 0]} raycast={() => null}>
            <cylinderGeometry args={[0.08, 0.26, 3.6, 10]} />
            <meshStandardMaterial color="#F8FAFC" metalness={0.7} />
          </mesh>
          <mesh ref={spireBeaconRef} position={[0, 5.7, 0]} raycast={() => null}>
            <sphereGeometry args={[0.36, 12, 12]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#22D3EE"
              emissiveIntensity={1.8}
            />
          </mesh>
        </group>
      </group>

      {/* ===================== D. CỬA HÀNG TIỆN LỢI 24/7 LUMAMART & TIỆM BÁNH PHÁP MAISON BAKERY ===================== */}
      <group>
        {/* 1) 🏪 Cửa Hàng Tiện Lợi 24/7 LumaMart (x ∈ [-31..-20.4], z ∈ [65.5..74.5] — Đi vào trong được!) */}
        <mesh
          position={[-25.7, 0.036, 70.0]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={() => null}
        >
          <planeGeometry args={[11.2, 9.6]} />
          <meshStandardMaterial color="#0F172A" roughness={0.55} />
        </mesh>
        <mesh
          position={[-25.7, 0.042, 70.0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[10.4, 8.8]} />
          <meshStandardMaterial color="#FEF9C3" roughness={0.42} />
        </mesh>
        {/* Tường Bao Cutaway 4 Phía Cửa Hàng Tiện Lợi 24/7 LumaMart (chừa đúng cửa Bắc x ∈ [-27.6..-23.8]) */}
        <HighContrastCutawayWall3D
          x={-25.7}
          z={74.45}
          length={10.8}
          axis="x"
          solidHeight={2.35}
          totalHeight={3.2}
          wallHex="#0F766E"
          wainscotHex="#FDE68A"
          accentHex="#10B981"
          shadowsEnabled={shadowsEnabled}
        />
        <HighContrastCutawayWall3D
          x={-30.95}
          z={70.0}
          length={8.8}
          axis="z"
          solidHeight={2.15}
          totalHeight={3.2}
          wallHex="#0F766E"
          wainscotHex="#FDE68A"
          accentHex="#10B981"
          shadowsEnabled={shadowsEnabled}
        />
        <HighContrastCutawayWall3D
          x={-20.45}
          z={70.0}
          length={8.8}
          axis="z"
          solidHeight={2.15}
          totalHeight={3.2}
          wallHex="#0F766E"
          wainscotHex="#FDE68A"
          accentHex="#10B981"
          shadowsEnabled={shadowsEnabled}
        />
        {[
          [-29.4, 3.2],
          [-22.0, 3.2],
        ].map(([nx, nlen], ni) => (
          <HighContrastCutawayWall3D
            key={`mart-n-${ni}`}
            x={nx}
            z={65.55}
            length={nlen}
            axis="x"
            solidHeight={0.96}
            totalHeight={0.96}
            wallHex="#047857"
            wainscotHex="#F97316"
            accentHex="#10B981"
            shadowsEnabled={shadowsEnabled}
          />
        ))}
        <AutomaticPortalEntrance3D
          portal={martPortal}
          selfPosRef={selfPosRef}
          primaryHex="#10B981"
          carpetHex="#047857"
          shadowsEnabled={shadowsEnabled}
        />
        {/* Tủ lạnh nước giải khát phát sáng & Kệ snack bên trong cửa hàng 24/7 */}
        {[-29.2, -25.7, -22.2].map((fx, fi) => (
          <mesh key={`fridge-${fi}`} position={[fx, 1.2, 73.85]}>
            <boxGeometry args={[2.6, 2.3, 0.65]} />
            <meshStandardMaterial
              color="#BAE6FD"
              emissive="#38BDF8"
              emissiveIntensity={0.45}
            />
          </mesh>
        ))}
        <group
          position={[-25.8, 0, 71.2]}
          onClick={(e) => {
            e.stopPropagation();
            onOpenIndoorStore("lumamart-247");
          }}
        >
          <mesh position={[0, 0.52, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[3.4, 1.04, 1.0]} />
            <meshStandardMaterial color="#10B981" roughness={0.42} />
          </mesh>
          <SpritePillLabel
            position={[0, 3.85, -5.2]}
            text="🏪 Cửa Hàng Tiện Lợi 24/7 LumaMart"
            subtext="Đi thẳng vào trong · [E / Click] Bánh mì nóng & Nước mát miễn phí!"
            borderHex="#10B981"
            scaleX={3.6}
          />
        </group>
        {/* Mái sọc 3 màu Cửa hàng 24/7 (tự động ẩn khi người chơi bước vào trong!) */}
        <group ref={martRoofRef} position={[-25.7, 3.35, 70.0]}>
          <mesh raycast={() => null}>
            <boxGeometry args={[11.0, 0.28, 9.4]} />
            <meshStandardMaterial color="#FFFFFF" />
          </mesh>
          {[
            [0.2, "#10B981"],
            [0.0, "#F97316"],
            [-0.2, "#EF4444"],
          ].map(([oy, col], si) => (
            <mesh key={si} position={[0, oy as number, -4.74]} raycast={() => null}>
              <boxGeometry args={[11.1, 0.16, 0.08]} />
              <meshBasicMaterial color={col as string} />
            </mesh>
          ))}
        </group>

        {/* 2) 🥐 Tiệm Bánh Ngọt Pháp Maison Bakery (x ∈ [-19.2..-9.2], z ∈ [69.2..74.5]) */}
        <group
          position={[-14.2, 0, 71.8]}
          onClick={(e) => {
            e.stopPropagation();
            onOpenIndoorStore("maison-bakery");
          }}
        >
          <mesh position={[0, 1.7, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[9.8, 3.4, 5.2]} />
            <meshStandardMaterial color="#FFF1F2" roughness={0.55} />
          </mesh>
          {/* Mái hiên sọc Hồng-Kem kiểu Paris */}
          <mesh position={[0, 2.65, -3.2]} rotation={[0.25, 0, 0]}>
            <boxGeometry args={[9.6, 0.16, 1.8]} />
            <meshStandardMaterial color="#FB7185" roughness={0.5} />
          </mesh>
          {/* Tủ kính trưng bày bánh sừng bò & bánh kem */}
          <mesh position={[0, 0.65, -2.8]}>
            <boxGeometry args={[4.6, 1.25, 0.9]} />
            <meshStandardMaterial color="#FDE68A" roughness={0.35} />
          </mesh>
          <SpritePillLabel
            position={[0, 4.1, -2.5]}
            text="🥐 Tiệm Bánh Pháp Maison Bakery"
            subtext="[E / Click] Kem Gelato Pháp & Trà chiều bàn vỉa hè"
            borderHex="#FB7185"
            scaleX={3.3}
          />
        </group>
      </group>
    </group>
  );
});
