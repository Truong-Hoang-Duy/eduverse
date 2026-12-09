"use client";

import { useFrame } from "@react-three/fiber";
import { memo, useRef } from "react";
import * as THREE from "three";

import {
  CITY_HARBOR_DOCKS,
  SEA_VOYAGE_BUOYS,
  type CityFleetCraftId,
} from "@/lib/classroom3d/city-fleet";
import { CITY_LANDMARKS } from "@/lib/classroom3d/layout";
import type { CityVenueHubId } from "@/lib/classroom3d/types";

import { FleetCraftMesh3D } from "./fleet-craft-3d";
import { SpritePillLabel } from "./sprite-label-3d";
import { RealisticPalmTree3D } from "./world-panorama-3d";

export interface CityOuterDistricts3DProps {
  shadowsEnabled: boolean;
  onFloorClick: (pt: THREE.Vector3) => void;
  onOpenVenueHub: (venueId: CityVenueHubId) => void;
  onBoardCraft?: (craftId: CityFleetCraftId) => void;
}

/**
 * 🌆 VÀNH ĐAI MỞ RỘNG THÀNH PHỐ CODELUMA (172m × 136m — 5 KHU ĐÔ THỊ THỂ THAO & VUI CHƠI MỚI):
 * 1) Khu Liên Hợp Thể Thao Phía Tây: Sân Bóng Rổ 3x3 NBA Street + Sân Đôi Cầu Lông & Pickleball
 * 2) Công Viên Vui Chơi Carnival Phía Bắc: Vòng Quay Ngựa Gỗ Carousel 3D + Đấu Trường Xe Điện Đụng + 3 Bạt Nhún Trampoline
 * 3) Đường Đua Go-Kart F1 & Lòng Chảo Trượt Ván Skatepark Phía Đông
 * 4) Sân Bóng Chuyền Bãi Biển · Phố Đêm Ẩm Thực Đèn Lồng · Bến Du Thuyền Phía Đông-Nam
 * 5) Đài Thiên Văn Vũ Trụ Mái Vòm Bạc & Đồi Cắm Trại Lửa Trại Phía Tây-Nam
 */
export const CityOuterDistricts3D = memo(function CityOuterDistricts3D({
  shadowsEnabled,
  onFloorClick,
  onOpenVenueHub,
  onBoardCraft,
}: CityOuterDistricts3DProps) {
  const carouselDeckRef = useRef<THREE.Group>(null);
  const horseRefs = useRef<(THREE.Group | null)[]>([]);
  const telescopeRef = useRef<THREE.Group>(null);
  const campfireRef = useRef<THREE.Mesh>(null);
  const mooredBoatsRef = useRef<(THREE.Group | null)[]>([]);
  const seaBuoysRef = useRef<(THREE.Group | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (carouselDeckRef.current) {
      carouselDeckRef.current.rotation.y = t * 0.65;
    }
    horseRefs.current.forEach((h, idx) => {
      if (!h) return;
      h.position.y = 0.85 + Math.sin(t * 2.8 + idx * 1.05) * 0.24;
    });
    if (telescopeRef.current) {
      telescopeRef.current.rotation.y = Math.sin(t * 0.25) * 0.45;
    }
    if (campfireRef.current) {
      const s = 0.92 + Math.sin(t * 9.5) * 0.12;
      campfireRef.current.scale.set(s, 0.95 + Math.cos(t * 11) * 0.14, s);
    }
    mooredBoatsRef.current.forEach((b, idx) => {
      if (!b) return;
      b.position.y = -0.95 + Math.sin(t * 2.1 + idx * 1.3) * 0.06;
      b.rotation.z = Math.sin(t * 1.7 + idx) * 0.03;
    });
    seaBuoysRef.current.forEach((buoy, idx) => {
      if (!buoy) return;
      buoy.position.y = -0.88 + Math.sin(t * 2.4 + idx * 1.1) * 0.09;
    });
  });

  const horseColors = [
    "#FB7185",
    "#38BDF8",
    "#FACC15",
    "#34D399",
    "#A855F7",
    "#F97316",
  ];

  return (
    <group>
      {/* ===================== 0. ĐẠI LỘ VÀNH ĐAI KẾT NỐI 12 ĐIỂM ĐẾN ===================== */}
      {/* Đường dạo lát đá Vành Đai Tây (x = -56.5), Vành Đai Đông (x = 56.5) & Đại Lộ Nam Ven Biển (z = 43.2) */}
      {[
        [-56.5, 0.024, 9.75, 5.2, 98.5],
        [56.5, 0.024, 9.75, 5.2, 98.5],
        [0, 0.025, 43.2, 146, 4.8],
        [0, 0.025, -45.2, 86, 4.8],
      ].map(([rx, ry, rz, rw, rd], idx) => (
        <mesh
          key={`ring-road-${idx}`}
          position={[rx, ry, rz]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[rw, rd]} />
          <meshStandardMaterial color="#E7DEC8" roughness={0.8} />
        </mesh>
      ))}

      {/* ===================== 1. KHU TÂY NGOÀI: LIÊN HỢP THỂ THAO (BÓNG RỔ 3x3 · CẦU LÔNG · PICKLEBALL) ===================== */}
      <group>
        {/* SÂN BÓNG RỔ ĐƯỜNG PHỐ 3x3 (x = -72, z = -20) */}
        <mesh
          position={[-72.0, 0.03, -20.0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[17.6, 26.4]} />
          <meshStandardMaterial color="#C2593F" roughness={0.62} />
        </mesh>
        <mesh
          position={[-72.0, 0.036, -20.0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[14.4, 23.2]} />
          <meshStandardMaterial color="#1E3A8A" roughness={0.55} />
        </mesh>
        {/* Vòng tròn giữa sân & 2 Khu vực 3 giây màu cam nổi bật */}
        <mesh position={[-72.0, 0.044, -20.0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[2.2, 24]} />
          <meshBasicMaterial
            color="#F97316"
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
          />
        </mesh>
        {[-29.2, -10.8].map((kz, ki) => (
          <mesh
            key={`bkey-${ki}`}
            position={[-72.0, 0.043, kz]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[4.4, 4.6]} />
            <meshBasicMaterial
              color="#EA580C"
              polygonOffset
              polygonOffsetFactor={-2}
              polygonOffsetUnits={-2}
            />
          </mesh>
        ))}

        {/* 2 Trụ Rổ Kính Cường Lực Bắc & Nam */}
        {[
          { hz: -31.8, dir: 1 },
          { hz: -8.2, dir: -1 },
        ].map(({ hz, dir }, hi) => (
          <group key={`hoop-${hi}`} position={[-72.0, 0, hz]}>
            <mesh position={[0, 1.85, 0]} castShadow={shadowsEnabled}>
              <cylinderGeometry args={[0.14, 0.18, 3.7, 10]} />
              <meshStandardMaterial color="#1E293B" metalness={0.5} />
            </mesh>
            <mesh position={[0, 3.35, dir * 0.72]} castShadow={shadowsEnabled}>
              <boxGeometry args={[1.85, 1.15, 0.08]} />
              <meshStandardMaterial
                color="#E0F2FE"
                transparent
                opacity={0.72}
                roughness={0.15}
              />
            </mesh>
            <mesh
              position={[0, 3.05, dir * 1.05]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <torusGeometry args={[0.28, 0.035, 8, 18]} />
              <meshStandardMaterial color="#F97316" emissive="#EA580C" emissiveIntensity={0.4} />
            </mesh>
            <mesh position={[0, 2.82, dir * 1.05]}>
              <cylinderGeometry args={[0.26, 0.18, 0.42, 10, 1, true]} />
              <meshBasicMaterial color="#FFFFFF" wireframe />
            </mesh>
          </group>
        ))}

        {/* Khán đài gỗ 2 bậc Sân Bóng Rổ */}
        <group position={[-82.4, 0, -20.0]}>
          <mesh position={[0, 0.24, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[1.4, 0.48, 14.0]} />
            <meshStandardMaterial color="#B07D52" roughness={0.68} />
          </mesh>
          <mesh position={[-0.85, 0.55, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[1.1, 0.96, 14.0]} />
            <meshStandardMaterial color="#9C6B43" roughness={0.7} />
          </mesh>
        </group>

        {/* Bảng Tương Tác Thi Ném Bóng Rổ 3x3 */}
        <group
          position={[
            CITY_LANDMARKS.basketballBoard.x,
            0,
            CITY_LANDMARKS.basketballBoard.z,
          ]}
          onClick={(e) => {
            e.stopPropagation();
            onOpenVenueHub("basketball_court");
          }}
        >
          <mesh position={[0, 0.62, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[0.9, 1.24, 1.8]} />
            <meshStandardMaterial color="#1E293B" />
          </mesh>
          <SpritePillLabel
            position={[0, 2.25, 0]}
            text="🏀 Sân Bóng Rổ Đường Phố 3x3"
            subtext="[E / Click] Thi Ném Rổ 3 Điểm & Swish!"
            borderHex="#F97316"
            scaleX={3.3}
          />
        </group>

        {/* CỤM SÂN ĐÔI CẦU LÔNG & PICKLEBALL (x = -72, z = +20) */}
        <mesh
          position={[-72.2, 0.028, 20.0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[19.2, 24.5]} />
          <meshStandardMaterial color="#334155" roughness={0.75} />
        </mesh>

        {/* Sân 1 (Trái): Sân Cầu Lông tiêu chuẩn xanh ngọc lục bảo */}
        <group position={[-76.6, 0, 20.0]}>
          <mesh
            position={[0, 0.036, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <planeGeometry args={[6.8, 18.4]} />
            <meshStandardMaterial color="#059669" roughness={0.58} />
          </mesh>
          {/* Lưới cầu lông cao 1.55m */}
          {[-3.45, 3.45].map((px) => (
            <mesh key={px} position={[px, 0.8, 0]}>
              <cylinderGeometry args={[0.05, 0.05, 1.6, 8]} />
              <meshStandardMaterial color="#E2E8F0" />
            </mesh>
          ))}
          <mesh position={[0, 1.15, 0]}>
            <boxGeometry args={[6.9, 0.72, 0.04]} />
            <meshStandardMaterial
              color="#F8FAFC"
              transparent
              opacity={0.48}
              wireframe
            />
          </mesh>
        </group>

        {/* Sân 2 (Phải): Sân Pickleball hiện đại xanh dương + vùng Kitchen cam */}
        <group position={[-67.6, 0, 20.0]}>
          <mesh
            position={[0, 0.036, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <planeGeometry args={[6.8, 18.4]} />
            <meshStandardMaterial color="#0284C7" roughness={0.55} />
          </mesh>
          <mesh
            position={[0, 0.043, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[6.6, 4.4]} />
            <meshBasicMaterial
              color="#FB923C"
              polygonOffset
              polygonOffsetFactor={-2}
              polygonOffsetUnits={-2}
            />
          </mesh>
          {/* Lưới Pickleball thấp 0.91m */}
          {[-3.45, 3.45].map((px) => (
            <mesh key={px} position={[px, 0.5, 0]}>
              <cylinderGeometry args={[0.05, 0.05, 1.0, 8]} />
              <meshStandardMaterial color="#0F172A" />
            </mesh>
          ))}
          <mesh position={[0, 0.52, 0]}>
            <boxGeometry args={[6.9, 0.82, 0.05]} />
            <meshStandardMaterial color="#F1F5F9" transparent opacity={0.55} wireframe />
          </mesh>
        </group>

        {/* Bảng Tương Tác Đấu Cầu Lông & Pickleball */}
        <group
          position={[
            CITY_LANDMARKS.racquetBoard.x,
            0,
            CITY_LANDMARKS.racquetBoard.z,
          ]}
          onClick={(e) => {
            e.stopPropagation();
            onOpenVenueHub("racquet_court");
          }}
        >
          <mesh position={[0, 0.6, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[0.9, 1.2, 1.8]} />
            <meshStandardMaterial color="#0F766E" />
          </mesh>
          <SpritePillLabel
            position={[0, 2.25, 0]}
            text="🏸 Sân Cầu Lông & Pickleball"
            subtext="[E / Click] Đấu Phản Xạ Cầu Lông / Pickleball!"
            borderHex="#14B8A6"
            scaleX={3.4}
          />
        </group>
      </group>

      {/* ===================== 2. KHU BẮC NGOÀI: CÔNG VIÊN VUI CHƠI CARNIVAL · VÒNG QUAY · BẠT NHÚN ===================== */}
      <group>
        {/* Quảng trường lát gạch sắc màu Carnival */}
        <mesh
          position={[0, 0.028, -56.0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[72.0, 17.5]} />
          <meshStandardMaterial color="#F3E8FF" roughness={0.72} />
        </mesh>

        {/* VÒNG QUAY NGỰA GỖ CAROUSEL 3D (x = -23, z = -56) */}
        <group
          position={[-23.0, 0, -56.0]}
          onClick={(e) => {
            e.stopPropagation();
            onOpenVenueHub("carnival_hub");
          }}
        >
          <mesh position={[0, 0.22, 0]} castShadow={shadowsEnabled}>
            <cylinderGeometry args={[5.2, 5.5, 0.44, 24]} />
            <meshStandardMaterial color="#FDE68A" roughness={0.45} />
          </mesh>
          <mesh position={[0, 2.3, 0]}>
            <cylinderGeometry args={[0.55, 0.65, 4.2, 14]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.45} roughness={0.3} />
          </mesh>
          <mesh position={[0, 5.1, 0]} castShadow={shadowsEnabled}>
            <coneGeometry args={[5.6, 2.1, 18]} />
            <meshStandardMaterial color="#F43F5E" roughness={0.42} />
          </mesh>
          <mesh position={[0, 6.4, 0]}>
            <sphereGeometry args={[0.42, 12, 12]} />
            <meshStandardMaterial color="#FACC15" emissive="#F59E0B" emissiveIntensity={0.8} />
          </mesh>

          <group ref={carouselDeckRef}>
            {horseColors.map((col, idx) => {
              const ang = (idx / horseColors.length) * Math.PI * 2;
              const rx = Math.cos(ang) * 3.7;
              const rz = Math.sin(ang) * 3.7;
              return (
                <group
                  key={col}
                  position={[rx, 0, rz]}
                  rotation={[0, -ang, 0]}
                >
                  <mesh position={[0, 2.2, 0]}>
                    <cylinderGeometry args={[0.045, 0.045, 3.9, 8]} />
                    <meshStandardMaterial color="#FDE047" metalness={0.6} />
                  </mesh>
                  <group
                    ref={(el) => {
                      horseRefs.current[idx] = el;
                    }}
                    position={[0, 0.9, 0]}
                  >
                    <mesh castShadow={shadowsEnabled}>
                      <boxGeometry args={[0.45, 0.45, 1.05]} />
                      <meshStandardMaterial color={col} roughness={0.35} />
                    </mesh>
                    <mesh position={[0, 0.36, 0.42]} rotation={[0.3, 0, 0]}>
                      <boxGeometry args={[0.34, 0.45, 0.36]} />
                      <meshStandardMaterial color={col} roughness={0.35} />
                    </mesh>
                  </group>
                </group>
              );
            })}
          </group>
        </group>

        {/* ĐẤU TRƯỜNG XE ĐIỆN ĐỤNG NEON (x = 0, z = -56) */}
        <group position={[0, 0, -56.0]}>
          <mesh
            position={[0, 0.04, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <planeGeometry args={[15.5, 11.2]} />
            <meshStandardMaterial color="#1E1B4B" roughness={0.4} metalness={0.25} />
          </mesh>
          {/* Thành đệm cao su phát sáng quanh sân Xe điện đụng */}
          {[
            [0, -5.6, 15.8, 0.35],
            [0, 5.6, 15.8, 0.35],
            [-7.75, 0, 0.35, 11.2],
            [7.75, 0, 0.35, 11.2],
          ].map(([bx, bz, bw, bd], bi) => (
            <mesh key={bi} position={[bx, 0.28, bz]}>
              <boxGeometry args={[bw, 0.52, bd]} />
              <meshStandardMaterial
                color="#EC4899"
                emissive="#F43F5E"
                emissiveIntensity={0.75}
              />
            </mesh>
          ))}
          {/* 2 Xe điện đụng trang trí ở góc sân */}
          {[
            [-4.6, -2.8, "#22D3EE", 0.5],
            [4.8, 2.6, "#FACC15", -2.2],
          ].map(([cx, cz, cc, cyaw], ci) => (
            <group
              key={ci}
              position={[cx as number, 0.06, cz as number]}
              rotation={[0, cyaw as number, 0]}
            >
              <mesh position={[0, 0.2, 0]}>
                <cylinderGeometry args={[0.85, 0.92, 0.32, 16]} />
                <meshStandardMaterial color="#0F172A" />
              </mesh>
              <mesh position={[0, 0.38, 0]}>
                <sphereGeometry args={[0.68, 14, 10]} />
                <meshStandardMaterial color={cc as string} roughness={0.25} />
              </mesh>
            </group>
          ))}
        </group>

        {/* 3 BẠT NHÚN TRAMPOLINE BẬT SIÊU CAO (x = 19.5, 24.0, 28.5, z = -56.0) */}
        {[19.5, 24.0, 28.5].map((tx, idx) => (
          <group key={`tramp-${idx}`} position={[tx, 0, -56.0]}>
            <mesh position={[0, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[1.45, 0.2, 10, 24]} />
              <meshStandardMaterial
                color={idx === 1 ? "#F43F5E" : "#0EA5E9"}
                roughness={0.4}
              />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[1.38, 1.38, 0.08, 24]} />
              <meshStandardMaterial color="#1E293B" roughness={0.6} />
            </mesh>
            {idx === 1 && (
              <SpritePillLabel
                position={[0, 2.2, 0]}
                text="🤸 3 Bạt Nhún Siêu Bật Cao"
                subtext="Chạy vào giữa bạt để bật tung lên trời!"
                borderHex="#F43F5E"
                scaleX={3.1}
              />
            )}
          </group>
        ))}

        {/* Cổng Vé Tương Tác Carnival */}
        <group
          position={[
            CITY_LANDMARKS.carnivalHub.x,
            0,
            CITY_LANDMARKS.carnivalHub.z,
          ]}
          onClick={(e) => {
            e.stopPropagation();
            onOpenVenueHub("carnival_hub");
          }}
        >
          <mesh position={[0, 0.65, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[2.6, 1.3, 1.2]} />
            <meshStandardMaterial color="#EC4899" roughness={0.4} />
          </mesh>
          <SpritePillLabel
            position={[0, 2.4, 0]}
            text="🎡 Công Viên Vui Chơi Carnival"
            subtext="[E / Click] Đấu Xe Điện Đụng & Quầy Kẹo Bông!"
            borderHex="#FB7185"
            scaleX={3.4}
          />
        </group>
      </group>

      {/* ===================== 3. KHU ĐÔNG NGOÀI: ĐƯỜNG ĐUA GO-KART F1 & LÒNG CHẢO SKATEPARK ===================== */}
      <group>
        {/* Mặt nhựa Đường Đua Go-Kart Khép Kín (x = 61..83, z = -34..-8) */}
        <mesh
          position={[72.0, 0.032, -21.0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[21.6, 26.8]} />
          <meshStandardMaterial color="#27303F" roughness={0.8} />
        </mesh>
        {/* Đảo cỏ giữa đường đua + Vỉa Kerb Đỏ-Trắng chuẩn F1 */}
        <mesh position={[72.0, 0.08, -21.0]}>
          <boxGeometry args={[9.2, 0.16, 11.2]} />
          <meshStandardMaterial color="#EF4444" roughness={0.55} />
        </mesh>
        <mesh position={[72.0, 0.17, -21.0]}>
          <boxGeometry args={[8.4, 0.12, 10.4]} />
          <meshStandardMaterial color="#4ADE80" roughness={0.8} />
        </mesh>

        {/* Cổng Xuất Phát Caro Đen-Trắng Đường Đua Go-Kart */}
        <group position={[64.5, 0, -14.0]}>
          {[-2.2, 2.2].map((px) => (
            <mesh key={px} position={[px, 1.75, 0]}>
              <cylinderGeometry args={[0.1, 0.12, 3.5, 8]} />
              <meshStandardMaterial color="#F8FAFC" />
            </mesh>
          ))}
          <mesh position={[0, 3.3, 0]}>
            <boxGeometry args={[4.8, 0.65, 0.3]} />
            <meshStandardMaterial color="#FACC15" roughness={0.35} />
          </mesh>
        </group>

        {/* Trạm Tương Tác Đua Go-Kart Time-Trial */}
        <group
          position={[CITY_LANDMARKS.kartHub.x, 0, CITY_LANDMARKS.kartHub.z]}
          onClick={(e) => {
            e.stopPropagation();
            onOpenVenueHub("kart_circuit");
          }}
        >
          <mesh position={[0, 0.62, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[1.1, 1.24, 2.0]} />
            <meshStandardMaterial color="#EAB308" roughness={0.4} />
          </mesh>
          <SpritePillLabel
            position={[0, 2.35, 0]}
            text="🏎️ Đường Đua Go-Kart & Skatepark"
            subtext="[E / Click] Đua Bấm Giờ F1 · Gọi xe [V] cán dải Turbo!"
            borderHex="#FACC15"
            scaleX={3.6}
          />
        </group>

        {/* LÒNG CHẢO TRƯỢT VÁN SKATEPARK HALF-PIPE (x = 71, z = 14) */}
        <group position={[71.0, 0, 14.0]}>
          <mesh
            position={[0, 0.035, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <planeGeometry args={[18.5, 13.5]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.5} />
          </mesh>
          {/* 2 dốc trượt ván gỗ uốn nghiêng 2 đầu */}
          <mesh position={[-6.8, 0.62, 0]} rotation={[0, 0, -0.38]}>
            <boxGeometry args={[4.2, 0.25, 10.5]} />
            <meshStandardMaterial color="#D97706" roughness={0.55} />
          </mesh>
          <mesh position={[6.8, 0.62, 0]} rotation={[0, 0, 0.38]}>
            <boxGeometry args={[4.2, 0.25, 10.5]} />
            <meshStandardMaterial color="#0EA5E9" roughness={0.55} />
          </mesh>
          <SpritePillLabel
            position={[0, 2.1, -4.8]}
            text="🛹 Lòng Chảo Trượt Ván Skatepark"
            subtext="Lướt Hoverboard [V] vào bệ phóng giữa sân!"
            borderHex="#38BDF8"
            scaleX={3.2}
          />
        </group>
      </group>

      {/* ===================== 4. KHU ĐÔNG-NAM NGOÀI: BÓNG CHUYỀN BÃI BIỂN · PHỐ ĐÊM ẨM THỰC · MARINA ===================== */}
      <group>
        {/* SÂN BÓNG CHUYỀN BÃI BIỂN (x = 71, z = 34) */}
        <mesh
          position={[71.0, 0.032, 34.0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[19.0, 16.5]} />
          <meshStandardMaterial color="#F6DFB0" roughness={0.85} />
        </mesh>
        {/* Lưới Bóng Chuyền Bãi Biển */}
        {[-7.6, 7.6].map((vx) => (
          <mesh key={vx} position={[71.0 + vx, 1.25, 34.0]}>
            <cylinderGeometry args={[0.07, 0.08, 2.5, 8]} />
            <meshStandardMaterial color="#92400E" />
          </mesh>
        ))}
        <mesh position={[71.0, 1.82, 34.0]}>
          <boxGeometry args={[15.2, 0.92, 0.05]} />
          <meshStandardMaterial color="#FEF08A" transparent opacity={0.62} wireframe />
        </mesh>

        <group
          position={[
            CITY_LANDMARKS.beachVolleyballBoard.x,
            0,
            CITY_LANDMARKS.beachVolleyballBoard.z,
          ]}
          onClick={(e) => {
            e.stopPropagation();
            onOpenVenueHub("beach_volleyball");
          }}
        >
          <mesh position={[0, 0.58, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[1.0, 1.16, 1.7]} />
            <meshStandardMaterial color="#EA580C" />
          </mesh>
          <SpritePillLabel
            position={[0, 2.25, 0]}
            text="🏐 Sân Bóng Chuyền Bãi Biển"
            subtext="[E / Click] Đập Bóng Chuyền Bãi Biển 2v2!"
            borderHex="#FB923C"
            scaleX={3.3}
          />
        </group>

        {/* PHỐ ĐÊM ẨM THỰC ĐÈN LỒNG VEN BIỂN (x = 24..50, z = 49..60) */}
        <mesh
          position={[35.5, 0.03, 53.5]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[28.0, 14.0]} />
          <meshStandardMaterial color="#D9B99B" roughness={0.75} />
        </mesh>

        {/* 4 Gian hàng Ẩm thực Mái Gỗ Nhật - Việt kèm Đèn lồng đỏ cam ấm áp */}
        {[
          [26.0, "#EF4444", "🐙 Takoyaki"],
          [31.5, "#F59E0B", "🍋 Trà Chanh"],
          [37.0, "#10B981", "🍢 BBQ Nướng"],
          [42.5, "#EC4899", "🍧 Chè Khúc Bạch"],
        ].map(([sx, scol, slabel], idx) => (
          <group
            key={`stall-${idx}`}
            position={[sx as number, 0, 50.2]}
            onClick={(e) => {
              e.stopPropagation();
              onOpenVenueHub("night_market");
            }}
          >
            <mesh position={[0, 0.55, 0]} castShadow={shadowsEnabled}>
              <boxGeometry args={[3.4, 1.1, 1.6]} />
              <meshStandardMaterial color="#9C6B43" roughness={0.68} />
            </mesh>
            <mesh position={[0, 2.15, 0]}>
              <boxGeometry args={[3.8, 0.22, 2.0]} />
              <meshStandardMaterial color={scol as string} roughness={0.5} />
            </mesh>
            {/* Đèn lồng phát sáng */}
            {[-1.3, 1.3].map((lx) => (
              <mesh key={lx} position={[lx, 1.8, 0.85]}>
                <sphereGeometry args={[0.18, 10, 10]} />
                <meshStandardMaterial
                  color="#FEF08A"
                  emissive="#F97316"
                  emissiveIntensity={1.2}
                />
              </mesh>
            ))}
            {idx === 1 && (
              <SpritePillLabel
                position={[2.5, 3.1, 0]}
                text="🍢 Phố Đêm Ẩm Thực Ven Biển"
                subtext={`[E / Click] Gọi món ngon (${slabel as string}, BBQ...)`}
                borderHex="#F59E0B"
                scaleX={3.4}
              />
            )}
          </group>
        ))}

      {/* Bến Du Thuyền Bờ Nam vươn thẳng qua bãi cát mới (z = 92) ra làn nước ngọc lam (x = 64, z = 84.5..101.5) */}
        <group position={[64.0, 0, 93.0]}>
          <mesh
            position={[0, 0.14, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <boxGeometry args={[10.5, 0.24, 17.0]} />
            <meshStandardMaterial color="#B07D52" roughness={0.66} />
          </mesh>
          {/* Trụ cọc gỗ lim cắm xuống bãi cát & đáy biển + Cọc bích neo tàu + Đèn lồng bến cảng */}
          {[-4.7, 4.7].map((px) =>
            [-5.8, -1.8, 2.2, 6.4].map((pz, pi) => (
              <group key={`sm-post-${px}-${pi}`} position={[px, 0, pz]}>
                <mesh position={[0, -0.58, 0]}>
                  <cylinderGeometry args={[0.16, 0.18, 1.35, 8]} />
                  <meshStandardMaterial color="#6D4C3D" roughness={0.78} />
                </mesh>
                <mesh position={[0, 0.45, 0]} castShadow={shadowsEnabled}>
                  <cylinderGeometry args={[0.13, 0.15, 0.55, 8]} />
                  <meshStandardMaterial color="#7C5438" roughness={0.7} />
                </mesh>
                {(pi === 1 || pi === 3) && (
                  <mesh position={[0, 0.82, 0]}>
                    <sphereGeometry args={[0.16, 10, 10]} />
                    <meshStandardMaterial
                      color="#FEF3C7"
                      emissive="#F59E0B"
                      emissiveIntensity={1.1}
                    />
                  </mesh>
                )}
              </group>
            ))
          )}
          <SpritePillLabel
            position={[0, 2.55, -2.5]}
            text="⚓ Bến Du Thuyền Bờ Nam"
            subtext="[E / Click Tàu] Lái Du Thuyền & Tàu Ngầm ra Hoàng Sa – Trường Sa!"
            borderHex="#38BDF8"
            scaleX={3.8}
          />
        </group>

        {/* Du Thuyền Hoàng Gia & Thuyền Buồm neo trên làn nước biển trong vắt ngoài mép sóng */}
        <group
          ref={(el) => {
            mooredBoatsRef.current[0] = el;
          }}
          position={[69.2, -0.95, 102.5]}
          onClick={(e) => {
            e.stopPropagation();
            onBoardCraft?.("luxury_yacht");
          }}
        >
          <FleetCraftMesh3D craftId="luxury_yacht" showWake={false} />
          <SpritePillLabel
            position={[0, 2.35, 0]}
            text="🛳️ Du Thuyền Hoàng Gia"
            subtext="[Click / E] Nhảy lên lái ra biển!"
            borderHex="#38BDF8"
            scaleX={2.7}
            scaleY={0.52}
          />
        </group>
        <group
          ref={(el) => {
            mooredBoatsRef.current[1] = el;
          }}
          position={[58.8, -0.95, 102.2]}
          onClick={(e) => {
            e.stopPropagation();
            onBoardCraft?.("sailboat");
          }}
        >
          <FleetCraftMesh3D craftId="sailboat" showWake={false} />
          <SpritePillLabel
            position={[0, 3.3, 0]}
            text="⛵ Thuyền Buồm Hải Âu"
            subtext="[Click / E] Giương buồm ra khơi!"
            borderHex="#FACC15"
            scaleX={2.6}
            scaleY={0.52}
          />
        </group>

        {[54.0, 76.0].map((px, pi) => (
          <RealisticPalmTree3D
            key={`mpalm-${pi}`}
            position={[px, 0, 48.5]}
            leanYaw={pi === 0 ? 0.6 : -0.8}
            scale={0.98}
            shadowsEnabled={shadowsEnabled}
          />
        ))}
      </group>

      {/* ===================== 5. KHU TÂY-NAM NGOÀI: ĐÀI THIÊN VĂN VŨ TRỤ & ĐỒI LỬA TRẠI ÂM NHẠC ===================== */}
      <group>
        {/* ĐÀI THIÊN VĂN VŨ TRỤ MÁI VÒM BẠC (x = -66, z = 54.5) */}
        <group
          position={[-66.0, 0, 54.5]}
          onClick={(e) => {
            e.stopPropagation();
            onOpenVenueHub("observatory_hub");
          }}
        >
          <mesh position={[0, 1.4, 0]} castShadow={shadowsEnabled}>
            <cylinderGeometry args={[4.2, 4.5, 2.8, 22]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.4} />
          </mesh>
          <mesh position={[0, 2.8, 0]} castShadow={shadowsEnabled}>
            <sphereGeometry
              args={[4.15, 22, 16, 0, Math.PI * 2, 0, Math.PI / 2]}
            />
            <meshStandardMaterial
              color="#CBD5E1"
              metalness={0.65}
              roughness={0.22}
            />
          </mesh>
          {/* Ống kính viễn vọng không gian xoay nhẹ hướng lên trời sao */}
          <group ref={telescopeRef} position={[0, 4.4, 0]}>
            <mesh position={[0, 0.9, 1.8]} rotation={[-0.72, 0, 0]}>
              <cylinderGeometry args={[0.42, 0.56, 4.2, 14]} />
              <meshStandardMaterial
                color="#1E3A8A"
                metalness={0.55}
                roughness={0.25}
              />
            </mesh>
            <mesh position={[0, 2.25, 3.35]} rotation={[-0.72, 0, 0]}>
              <cylinderGeometry args={[0.46, 0.46, 0.16, 14]} />
              <meshStandardMaterial
                color="#38BDF8"
                emissive="#0EA5E9"
                emissiveIntensity={1.1}
              />
            </mesh>
          </group>
        </group>

        <group
          position={[
            CITY_LANDMARKS.observatoryDome.x,
            0,
            CITY_LANDMARKS.observatoryDome.z,
          ]}
          onClick={(e) => {
            e.stopPropagation();
            onOpenVenueHub("observatory_hub");
          }}
        >
          <mesh position={[0, 0.6, 0]}>
            <cylinderGeometry args={[0.55, 0.7, 1.2, 14]} />
            <meshStandardMaterial color="#312E81" />
          </mesh>
          <SpritePillLabel
            position={[0, 2.35, 0]}
            text="🔭 Đài Thiên Văn Vũ Trụ CodeLuma"
            subtext="[E / Click] Ngắm 6 Hành Tinh & Đố Vui Thiên Văn!"
            borderHex="#818CF8"
            scaleX={3.5}
          />
        </group>

        {/* ĐỒI LỬA TRẠI ÂM NHẠC & BÀN CỜ VUA KHỔNG LỒ NGOÀI TRỜI (x = -36, z = 54) */}
        <group position={[-36.0, 0, 54.0]}>
          <mesh
            position={[0, 0.03, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <circleGeometry args={[7.2, 28]} />
            <meshStandardMaterial color="#8D6E63" roughness={0.85} />
          </mesh>
          {/* Vòng đá & Ngọn lửa trại 3D bập bùng */}
          <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.95, 0.22, 8, 16]} />
            <meshStandardMaterial color="#64748B" roughness={0.85} />
          </mesh>
          <mesh ref={campfireRef} position={[0, 0.72, 0]}>
            <coneGeometry args={[0.68, 1.35, 8]} />
            <meshStandardMaterial
              color="#F97316"
              emissive="#FB923C"
              emissiveIntensity={1.5}
            />
          </mesh>
          {/* 3 Khúc gỗ ngồi quây quần quanh lửa trại */}
          {[
            [-3.2, 0, 0],
            [3.2, 0, 0],
            [0, 3.2, Math.PI / 2],
          ].map(([lx, lz, lrot], li) => (
            <mesh
              key={li}
              position={[lx, 0.24, lz]}
              rotation={[0, lrot, Math.PI / 2]}
              castShadow={shadowsEnabled}
            >
              <cylinderGeometry args={[0.24, 0.24, 2.4, 10]} />
              <meshStandardMaterial color="#7C5438" roughness={0.78} />
            </mesh>
          ))}
          <SpritePillLabel
            position={[0, 2.35, 0]}
            text="🔥 Lửa Trại Glamping & Nhạc Acoustic"
            subtext="Ngồi ghế khúc gỗ [E] quây quần cùng bạn bè!"
            borderHex="#FB923C"
            scaleX={3.2}
          />
        </group>

        {/* Bàn Cờ Vua Khổng Lồ Ngoài Trời (x = -49, z = 54) */}
        <group position={[-49.0, 0.036, 54.0]}>
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3].map((c) => (
              <mesh
                key={`${r}-${c}`}
                position={[(c - 1.5) * 1.6, 0, (r - 1.5) * 1.6]}
                rotation={[-Math.PI / 2, 0, 0]}
                onClick={(e) => {
                  e.stopPropagation();
                  onFloorClick(e.point.clone());
                }}
              >
                <planeGeometry args={[1.58, 1.58]} />
                <meshBasicMaterial
                  color={(r + c) % 2 === 0 ? "#F8FAFC" : "#1E293B"}
                  polygonOffset
                  polygonOffsetFactor={-2}
                  polygonOffsetUnits={-2}
                />
              </mesh>
            ))
          )}
        </group>

        {/* 🚁 SÂN ĐỖ TRỰC THĂNG HELIPAD & ĐĨA BAY UFO (x = -77.5, z = 54.5 & 47.0) */}
        <group
          position={[-77.5, 0, 54.5]}
          onClick={(e) => {
            e.stopPropagation();
            onBoardCraft?.("mini_copter");
          }}
        >
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[3.8, 28]} />
            <meshStandardMaterial color="#1E293B" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.048, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[3.2, 3.55, 28]} />
            <meshBasicMaterial
              color="#FACC15"
              polygonOffset
              polygonOffsetFactor={-2}
              polygonOffsetUnits={-2}
            />
          </mesh>
          <FleetCraftMesh3D craftId="mini_copter" shirtColor="#F43F5E" />
          <SpritePillLabel
            position={[0, 2.45, 0]}
            text="🚁 Sân Đỗ Trực Thăng SkyCopter"
            subtext="[Click / E] Cất cánh bay khắp Đảo & Biển 360°!"
            borderHex="#F43F5E"
            scaleX={3.4}
          />
        </group>

        <group
          position={[-77.5, 0.15, 47.0]}
          onClick={(e) => {
            e.stopPropagation();
            onBoardCraft?.("hover_ufo");
          }}
        >
          <FleetCraftMesh3D craftId="hover_ufo" />
          <SpritePillLabel
            position={[0, 1.85, 0]}
            text="🛸 Đĩa Bay Lưỡng Cư UFO"
            subtext="[Click / E] Lướt từ Phố thẳng ra Biển!"
            borderHex="#A855F7"
            scaleX={2.9}
            scaleY={0.54}
          />
        </group>
      </group>

      {/* ===================== 6. BẾN CẢNG ĐẠI LỘ TÂY · BẾN VỊNH ĐÔNG · GA TÀU ĐIỆN & 6 PHAO HẢI TRÌNH ===================== */}
      {/* Bến Cảng Phố Hàng Rong Bờ Tây (x = -112..-125, z = 0) vươn qua bãi cát ra sóng biển + Ca Nô Cao Tốc */}
      <group position={[-118.3, 0, 0]}>
        <mesh
          position={[0, 0.14, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <boxGeometry args={[12.6, 0.24, 6.6]} />
          <meshStandardMaterial color="#B07D52" roughness={0.66} />
        </mesh>
        {[-5.2, -1.6, 2.2].map((px, pi) =>
          [-2.85, 2.85].map((pz) => (
            <group key={`wh-post-${pi}-${pz}`} position={[px, 0, pz]}>
              <mesh position={[0, -0.58, 0]}>
                <cylinderGeometry args={[0.15, 0.17, 1.35, 8]} />
                <meshStandardMaterial color="#6D4C3D" roughness={0.78} />
              </mesh>
              <mesh position={[0, 0.44, 0]} castShadow={shadowsEnabled}>
                <cylinderGeometry args={[0.12, 0.14, 0.52, 8]} />
                <meshStandardMaterial color="#7C5438" roughness={0.7} />
              </mesh>
              {pi === 0 && (
                <mesh position={[0, 0.8, 0]}>
                  <sphereGeometry args={[0.15, 10, 10]} />
                  <meshStandardMaterial
                    color="#E0F2FE"
                    emissive="#38BDF8"
                    emissiveIntensity={1.1}
                  />
                </mesh>
              )}
            </group>
          ))
        )}
      </group>
      <group
        ref={(el) => {
          mooredBoatsRef.current[2] = el;
        }}
        position={[CITY_HARBOR_DOCKS[1].seaX + 0.7, -0.95, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onBoardCraft?.("speedboat");
        }}
      >
        <FleetCraftMesh3D craftId="speedboat" showWake={false} />
        <SpritePillLabel
          position={[0, 1.9, 0]}
          text="🛥️ Bến Cảng Tây · Ca Nô Cao Tốc"
          subtext="[Click / E] Lái Ca Nô tuần duyên ra khơi!"
          borderHex="#38BDF8"
          scaleX={3.1}
        />
      </group>

      {/* Bến Thuyền Phố Đèn Lồng Bờ Đông (x = 112..125, z = 24) vươn ra mặt nước + Mô Tô Nước Jet-Ski */}
      <group position={[118.3, 0, 24.0]}>
        <mesh
          position={[0, 0.14, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <boxGeometry args={[12.6, 0.24, 6.0]} />
          <meshStandardMaterial color="#B07D52" roughness={0.66} />
        </mesh>
        {[-2.2, 1.6, 5.2].map((px, pi) =>
          [-2.6, 2.6].map((pz) => (
            <group key={`eh-post-${pi}-${pz}`} position={[px, 0, pz]}>
              <mesh position={[0, -0.58, 0]}>
                <cylinderGeometry args={[0.15, 0.17, 1.35, 8]} />
                <meshStandardMaterial color="#6D4C3D" roughness={0.78} />
              </mesh>
              <mesh position={[0, 0.44, 0]} castShadow={shadowsEnabled}>
                <cylinderGeometry args={[0.12, 0.14, 0.52, 8]} />
                <meshStandardMaterial color="#7C5438" roughness={0.7} />
              </mesh>
              {pi === 2 && (
                <mesh position={[0, 0.8, 0]}>
                  <sphereGeometry args={[0.15, 10, 10]} />
                  <meshStandardMaterial
                    color="#CCFBF1"
                    emissive="#14B8A6"
                    emissiveIntensity={1.1}
                  />
                </mesh>
              )}
            </group>
          ))
        )}
      </group>
      <group
        ref={(el) => {
          mooredBoatsRef.current[3] = el;
        }}
        position={[CITY_HARBOR_DOCKS[2].seaX - 0.8, -0.95, 24.0]}
        rotation={[0, Math.PI / 2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onBoardCraft?.("jet_ski");
        }}
      >
        <FleetCraftMesh3D craftId="jet_ski" showWake={false} />
        <SpritePillLabel
          position={[0, 1.8, 0]}
          text="🚤 Bến Đông · Mô Tô Nước Jet-Ski"
          subtext="[Click / E] Cưỡi sóng ra Ngọn Hải Đăng!"
          borderHex="#06B6D4"
          scaleX={3.1}
        />
      </group>

      {/* 🚆 GA TÀU ĐIỆN ĐÔ THỊ CODELUMA EXPRESS & ĐƯỜNG RAY ĐÔI VÀNH ĐAI BẮC (x = -14, z = -45.2) */}
      <group position={[0, 0.036, -45.2]}>
        {[-0.55, 0.55].map((rz) => (
          <mesh key={rz} position={[0, 0, rz]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[84.0, 0.14]} />
            <meshBasicMaterial
              color="#64748B"
              polygonOffset
              polygonOffsetFactor={-2}
              polygonOffsetUnits={-2}
            />
          </mesh>
        ))}
      </group>
      <group
        position={[-14.0, 0, -45.2]}
        rotation={[0, Math.PI / 2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onBoardCraft?.("metro_train");
        }}
      >
        <FleetCraftMesh3D craftId="metro_train" />
        <SpritePillLabel
          position={[0, 2.3, 0]}
          text="🚆 Ga Tàu Điện CodeLuma Express"
          subtext="[Click / E] Lên buồng lái Tàu Điện chạy quanh phố!"
          borderHex="#10B981"
          scaleX={3.4}
        />
      </group>

      {/* 🌊 6 PHAO HẢI TRÌNH PHÁT SÁNG TRÊN ĐẠI DƯƠNG 360° */}
      {SEA_VOYAGE_BUOYS.map((buoy, idx) => (
        <group
          key={buoy.id}
          ref={(el) => {
            seaBuoysRef.current[idx] = el;
          }}
          position={[buoy.x, -0.88, buoy.z]}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <mesh position={[0, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.15, 0.24, 10, 20]} />
            <meshStandardMaterial color={buoy.colorHex} roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.15, 0]}>
            <cylinderGeometry args={[0.14, 0.24, 1.8, 10]} />
            <meshStandardMaterial color="#F8FAFC" />
          </mesh>
          <mesh position={[0, 2.15, 0]}>
            <sphereGeometry args={[0.32, 12, 12]} />
            <meshStandardMaterial
              color={buoy.colorHex}
              emissive={buoy.colorHex}
              emissiveIntensity={1.6}
            />
          </mesh>
          <SpritePillLabel
            position={[0, 3.05, 0]}
            text={`${buoy.emoji} ${buoy.name}`}
            subtext="Trạm Hải Trình Trên Biển"
            borderHex={buoy.colorHex}
            scaleX={2.9}
            scaleY={0.54}
          />
        </group>
      ))}
    </group>
  );
});
