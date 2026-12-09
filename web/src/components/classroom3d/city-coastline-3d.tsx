"use client";

import { useFrame } from "@react-three/fiber";
import { memo, useRef } from "react";
import * as THREE from "three";

import type { TimeOfDay } from "@/lib/classroom3d/types";

import { SpritePillLabel } from "./sprite-label-3d";
import { RealisticPalmTree3D } from "./world-panorama-3d";

export interface CityCoastline3DProps {
  timeOfDay?: TimeOfDay;
  shadowsEnabled: boolean;
  onFloorClick: (pt: THREE.Vector3) => void;
}

/**
 * Đoạn Lan Can Đá Trắng Địa Trung Hải kèm Trụ Đá & Phao Cứu Sinh Đỏ-Trắng dọc bờ biển.
 * Thiết kế chia theo từng nhịp mở cổng cho 3 Bến Cảng, Bãi Tắm Vịnh Ngọc & 2 Đài Vọng Cảnh.
 */
function CoastalBalustradeSegment({
  axis,
  fixedCoord,
  start,
  end,
  seaDir,
  shadowsEnabled,
}: {
  axis: "x" | "z";
  fixedCoord: number;
  start: number;
  end: number;
  /** Hướng ra biển: +1 hoặc -1 vuông góc với trục lan can */
  seaDir: 1 | -1;
  shadowsEnabled: boolean;
}) {
  const length = Math.abs(end - start);
  const mid = (start + end) / 2;
  const pillarCount = Math.max(2, Math.round(length / 6.2) + 1);
  const step = length / (pillarCount - 1);

  const pos: [number, number, number] =
    axis === "x" ? [mid, 0, fixedCoord] : [fixedCoord, 0, mid];
  const railArgs: [number, number, number] =
    axis === "x" ? [length, 0.11, 0.24] : [0.24, 0.11, length];
  const plinthArgs: [number, number, number] =
    axis === "x" ? [length, 0.16, 0.32] : [0.32, 0.16, length];

  // Các song con tiện trắng giữa hai thanh lan can (thưa vừa phải để giữ FPS cực mượt)
  const balusterCount = Math.max(3, Math.floor(length / 1.45));
  const balusterStep = length / (balusterCount + 1);

  return (
    <group position={pos}>
      {/* Bệ chân đá cẩm thạch kem & Tay vịn trên trắng ngà */}
      <mesh position={[0, 0.08, 0]}>
        <boxGeometry args={plinthArgs} />
        <meshStandardMaterial color="#EAE0D0" roughness={0.68} />
      </mesh>
      <mesh position={[0, 0.78, 0]} castShadow={shadowsEnabled}>
        <boxGeometry args={railArgs} />
        <meshStandardMaterial color="#FAF8F5" roughness={0.48} />
      </mesh>

      {/* Song con tiện trắng thanh thoát */}
      {Array.from({ length: balusterCount }, (_, bi) => {
        const offset = -length / 2 + balusterStep * (bi + 1);
        const bp: [number, number, number] =
          axis === "x" ? [offset, 0.44, 0] : [0, 0.44, offset];
        return (
          <mesh key={`bal-${bi}`} position={bp}>
            <cylinderGeometry args={[0.042, 0.052, 0.56, 6]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.5} />
          </mesh>
        );
      })}

      {/* Hệ trụ cột chính kèm quả cầu đá đỉnh trụ & Phao cứu sinh hàng hải */}
      {Array.from({ length: pillarCount }, (_, pi) => {
        const offset = -length / 2 + step * pi;
        const pp: [number, number, number] =
          axis === "x" ? [offset, 0, 0] : [0, 0, offset];
        const showLifebuoy = pi > 0 && pi < pillarCount - 1 && pi % 3 === 1;
        const buoyPos: [number, number, number] =
          axis === "x" ? [0, 0.48, seaDir * 0.21] : [seaDir * 0.21, 0.48, 0];
        const buoyRot: [number, number, number] =
          axis === "x" ? [0, 0, 0] : [0, Math.PI / 2, 0];

        return (
          <group key={`pil-${pi}`} position={pp}>
            <mesh position={[0, 0.46, 0]} castShadow={shadowsEnabled}>
              <boxGeometry args={[0.38, 0.92, 0.38]} />
              <meshStandardMaterial color="#F5F0E6" roughness={0.52} />
            </mesh>
            <mesh position={[0, 1.02, 0]}>
              <sphereGeometry args={[0.15, 10, 10]} />
              <meshStandardMaterial color="#FFFBEB" roughness={0.42} />
            </mesh>
            {showLifebuoy && (
              <group position={buoyPos} rotation={buoyRot}>
                <mesh>
                  <torusGeometry args={[0.24, 0.075, 8, 16]} />
                  <meshStandardMaterial color="#EF4444" roughness={0.4} />
                </mesh>
                <mesh rotation={[0, 0, Math.PI / 4]}>
                  <torusGeometry args={[0.242, 0.062, 6, 4]} />
                  <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
                </mesh>
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
}

/** Đèn Cầu Đôi Đại Lộ Ven Biển (tỏa ánh vàng mật ong ấm áp lúc Hoàng hôn & Đêm) */
function OceanBoulevardLamp({
  x,
  z,
  axis,
  isEvening,
  shadowsEnabled,
}: {
  x: number;
  z: number;
  axis: "x" | "z";
  isEvening: boolean;
  shadowsEnabled: boolean;
}) {
  return (
    <group
      position={[x, 0, z]}
      rotation={[0, axis === "z" ? Math.PI / 2 : 0, 0]}
    >
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.16, 0.24, 0.44, 8]} />
        <meshStandardMaterial color="#1E293B" metalness={0.45} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.85, 0]} castShadow={shadowsEnabled}>
        <cylinderGeometry args={[0.065, 0.09, 3.1, 8]} />
        <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[0, 3.28, 0]}>
        <boxGeometry args={[1.05, 0.07, 0.07]} />
        <meshStandardMaterial color="#334155" metalness={0.5} />
      </mesh>
      {[-0.48, 0.48].map((gx) => (
        <mesh key={gx} position={[gx, 3.44, 0]}>
          <sphereGeometry args={[0.21, 10, 10]} />
          <meshStandardMaterial
            color="#FFFBEB"
            emissive={isEvening ? "#F59E0B" : "#FEF3C7"}
            emissiveIntensity={isEvening ? 1.5 : 0.45}
            roughness={0.2}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Bộ Dù Bãi Biển Kẻ Sắc Màu + Đôi Ghế Dài Tắm Nắng Resort */
function BeachUmbrellaLoungeSet3D({
  position,
  rotationY = 0,
  canopyHex,
  shadowsEnabled,
}: {
  position: [number, number, number];
  rotationY?: number;
  canopyHex: string;
  shadowsEnabled: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Trụ dù & Tán dù 2 lớp sọc trắng - màu nhiệt đới */}
      <mesh position={[0, 1.25, 0]}>
        <cylinderGeometry args={[0.045, 0.055, 2.5, 8]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.4} />
      </mesh>
      <mesh position={[0, 2.42, 0]} castShadow={shadowsEnabled}>
        <coneGeometry args={[1.55, 0.56, 10]} />
        <meshStandardMaterial color={canopyHex} roughness={0.52} />
      </mesh>
      <mesh position={[0, 2.58, 0]}>
        <coneGeometry args={[0.82, 0.34, 10]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.48} />
      </mesh>

      {/* Bàn gỗ tròn nhỏ đặt ly nước dừa */}
      <mesh position={[0, 0.28, 0.15]}>
        <cylinderGeometry args={[0.36, 0.32, 0.42, 10]} />
        <meshStandardMaterial color="#D4A373" roughness={0.65} />
      </mesh>

      {/* 2 Ghế dài tắm nắng có tựa đầu nâng nghiêng */}
      {[
        [-0.98, "#38BDF8"],
        [0.98, "#FB7185"],
      ].map(([lx, towelCol], idx) => (
        <group key={idx} position={[lx as number, 0, 0.1]}>
          <mesh position={[0, 0.18, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[0.78, 0.12, 1.85]} />
            <meshStandardMaterial color="#FAF8F5" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.34, -0.72]} rotation={[0.45, 0, 0]}>
            <boxGeometry args={[0.74, 0.1, 0.55]} />
            <meshStandardMaterial color="#FAF8F5" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.25, 0.12]}>
            <boxGeometry args={[0.64, 0.03, 1.15]} />
            <meshStandardMaterial color={towelCol as string} roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Cụm Đá Ghềnh Bờ Biển Tự Nhiên nhô ra làn sóng ngọc lam ở các mũi đảo */
function CoastalRockCluster3D({
  position,
  scale = 1,
  rotationY = 0,
}: {
  position: [number, number, number];
  scale?: number;
  rotationY?: number;
}) {
  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      scale={[scale, scale, scale]}
    >
      <mesh position={[0, 0.32, 0]} scale={[1.45, 0.72, 1.18]}>
        <dodecahedronGeometry args={[1.25, 0]} />
        <meshStandardMaterial color="#8C8275" roughness={0.86} />
      </mesh>
      <mesh position={[1.35, 0.18, 0.65]} scale={[1.15, 0.58, 0.95]}>
        <dodecahedronGeometry args={[0.95, 0]} />
        <meshStandardMaterial color="#A39887" roughness={0.84} />
      </mesh>
      <mesh position={[-1.2, 0.14, 0.78]} scale={[1.05, 0.52, 1.1]}>
        <dodecahedronGeometry args={[0.88, 0]} />
        <meshStandardMaterial color="#78716C" roughness={0.88} />
      </mesh>
      <mesh position={[0.35, -0.05, 1.55]} scale={[1.3, 0.4, 0.9]}>
        <dodecahedronGeometry args={[0.76, 0]} />
        <meshStandardMaterial color="#9CA3AF" roughness={0.76} />
      </mesh>
    </group>
  );
}

/**
 * 🌊 ĐẠI LỘ BỜ BIỂN ĐỊA TRUNG HẢI · VỊNH BÃI TẮM CÁT VÀNG · HẢI ĐĂNG & CHÒI HOÀNG HÔN 360°
 * Bao bọc toàn bộ chu vi Thành phố (172m × 136m) với 0 z-fighting, 0 chặn 3 Bến Cảng và giữ trọn 60–144 FPS.
 */
export const CityCoastline3D = memo(function CityCoastline3D({
  timeOfDay = "morning",
  shadowsEnabled,
  onFloorClick,
}: CityCoastline3DProps) {
  const lighthouseBeamRef = useRef<THREE.Group>(null);
  const isEvening = timeOfDay === "sunset" || timeOfDay === "studio_night";

  useFrame(({ clock }) => {
    if (lighthouseBeamRef.current) {
      lighthouseBeamRef.current.rotation.y = clock.getElapsedTime() * 0.85;
    }
  });

  // Rặng dừa nhiệt đới uốn mình ra phía đại dương quanh cả 4 bờ cát & đại lộ biển mở rộng (232m × 184m)
  const coastalPalms: [number, number, number, number, number][] = [
    // Bờ Nam & Vịnh Bãi Tắm Cát Vàng (z = 92)
    [-23.5, 0, 87.5, 0.35, 1.04],
    [-14.0, -0.78, 94.2, 0.15, 0.96],
    [13.5, -0.78, 94.2, -0.2, 0.98],
    [19.5, 0, 87.8, -0.35, 1.05],
    [-56.0, 0, 89.0, 0.25, 0.98],
    [-88.0, 0, 89.2, 0.45, 0.94],
    [52.5, 0, 89.0, -0.25, 0.96],
    [94.5, 0, 88.8, -0.45, 1.02],
    // Bờ Đông (x = +116)
    [114.2, 0, 62.0, -1.45, 0.98],
    [118.6, -0.78, 36.0, -1.55, 0.94],
    [118.6, -0.78, 11.5, -1.62, 0.94],
    [114.2, 0, -58.0, -1.4, 0.96],
    // Bờ Tây (x = -116)
    [-114.2, 0, 58.0, 1.48, 0.98],
    [-118.6, -0.78, 14.5, 1.58, 0.94],
    [-118.6, -0.78, -14.5, 1.52, 0.94],
    [-114.2, 0, -60.0, 1.38, 0.96],
    // Bờ Bắc (z = -92)
    [-76.0, 0, -89.2, 3.0, 0.96],
    [-38.0, 0, -89.4, 2.9, 0.94],
    [38.0, 0, -89.4, -2.9, 0.94],
    [78.0, 0, -89.2, -2.8, 0.98],
  ];

  // Đèn Cầu Đôi dọc theo Đại Lộ Dạo Biển 4 phía
  const boulevardLamps: [number, number, "x" | "z"][] = [
    [-92, 89.6, "x"],
    [-60, 89.6, "x"],
    [-26, 89.6, "x"],
    [22, 89.6, "x"],
    [52, 89.6, "x"],
    [94, 89.6, "x"],
    [-113.8, -64, "z"],
    [-113.8, -20, "z"],
    [-113.8, 20, "z"],
    [-113.8, 64, "z"],
    [114.0, -64, "z"],
    [114.0, -18, "z"],
    [114.0, 14, "z"],
    [114.0, 64, "z"],
    [-84, -89.8, "x"],
    [-20, -89.8, "x"],
    [20, -89.8, "x"],
    [84, -89.8, "x"],
  ];

  // Ghế băng gỗ hướng biển dọc đại lộ dạo mát
  const coastalBenches: [number, number, number][] = [
    [-74, 90.2, 0],
    [-36, 90.2, 0],
    [34, 90.2, 0],
    [80, 90.2, 0],
    [-114.3, -38, -Math.PI / 2],
    [-114.3, 42, -Math.PI / 2],
    [114.4, -38, Math.PI / 2],
    [114.4, 62, Math.PI / 2],
  ];

  return (
    <group>
      {/* ===================== 1. ĐẠI LỘ DẠO BIỂN LÁT ĐÁ CẨM THẠCH KEM & GỜ KÈ TRAVERTINE 360° (232m × 184m) ===================== */}
      {[
        [0, 0.018, 89.9, 229.6, 3.6],
        [0, 0.018, -90.1, 229.6, 3.2],
        [-114.2, 0.019, 0, 3.0, 178.0],
        [114.3, 0.019, 0, 2.8, 178.0],
      ].map(([px, py, pz, pw, pd], idx) => (
        <mesh
          key={`prom-${idx}`}
          position={[px, py, pz]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[pw, pd]} />
          <meshStandardMaterial color="#EFE6D5" roughness={0.76} />
        </mesh>
      ))}

      {/* Viền Gờ Đá Hoa Cương Kem & Dải Đèn Hắt Bờ Kè tinh tế khi Hoàng Hôn / Ban Đêm */}
      {[
        [0, -0.06, 92.38, 232.8, 0.14, 0.16],
        [0, -0.06, -92.38, 232.8, 0.14, 0.16],
        [-116.38, -0.06, 0, 0.16, 0.14, 184.8],
        [116.38, -0.06, 0, 0.16, 0.14, 184.8],
      ].map(([cx, cy, cz, cw, ch, cd], idx) => (
        <mesh key={`cove-led-${idx}`} position={[cx, cy, cz]}>
          <boxGeometry args={[cw, ch, cd]} />
          <meshStandardMaterial
            color={isEvening ? "#38BDF8" : "#F5EFE6"}
            emissive={isEvening ? "#0EA5E9" : "#000000"}
            emissiveIntensity={isEvening ? 0.85 : 0}
            roughness={0.45}
          />
        </mesh>
      ))}

      {/* Hệ Lan Can Trắng Địa Trung Hải chừa lối mở thông thoáng tại Bãi Tắm & 3 Bến Cảng */}
      {/* Bờ Nam (mở rộng tại Vịnh Bãi Tắm [-21..17] & Bến Du Thuyền Nam [57.5..70.5]) */}
      <CoastalBalustradeSegment
        axis="x"
        fixedCoord={91.65}
        start={-113.6}
        end={-21.2}
        seaDir={1}
        shadowsEnabled={shadowsEnabled}
      />
      <CoastalBalustradeSegment
        axis="x"
        fixedCoord={91.65}
        start={17.2}
        end={57.5}
        seaDir={1}
        shadowsEnabled={shadowsEnabled}
      />
      <CoastalBalustradeSegment
        axis="x"
        fixedCoord={91.65}
        start={70.5}
        end={113.8}
        seaDir={1}
        shadowsEnabled={shadowsEnabled}
      />

      {/* Bờ Bắc (mở tại Đài Vọng Cảnh Vịnh Bắc [-6..6]) */}
      <CoastalBalustradeSegment
        axis="x"
        fixedCoord={-91.65}
        start={-113.6}
        end={-6.0}
        seaDir={-1}
        shadowsEnabled={shadowsEnabled}
      />
      <CoastalBalustradeSegment
        axis="x"
        fixedCoord={-91.65}
        start={6.0}
        end={113.6}
        seaDir={-1}
        shadowsEnabled={shadowsEnabled}
      />

      {/* Bờ Tây (mở tại Bến Cảng Phố Hàng Rong [-4.6..4.6]) */}
      <CoastalBalustradeSegment
        axis="z"
        fixedCoord={-115.65}
        start={-89.0}
        end={-4.6}
        seaDir={-1}
        shadowsEnabled={shadowsEnabled}
      />
      <CoastalBalustradeSegment
        axis="z"
        fixedCoord={-115.65}
        start={4.6}
        end={89.0}
        seaDir={-1}
        shadowsEnabled={shadowsEnabled}
      />

      {/* Bờ Đông (mở tại Đài Ngắm Biển Đông [-4.6..4.6] & Bến Phố Đèn Lồng [20.4..27.6]) */}
      <CoastalBalustradeSegment
        axis="z"
        fixedCoord={115.65}
        start={-89.0}
        end={-4.6}
        seaDir={1}
        shadowsEnabled={shadowsEnabled}
      />
      <CoastalBalustradeSegment
        axis="z"
        fixedCoord={115.65}
        start={4.6}
        end={20.4}
        seaDir={1}
        shadowsEnabled={shadowsEnabled}
      />
      <CoastalBalustradeSegment
        axis="z"
        fixedCoord={115.65}
        start={27.6}
        end={89.0}
        seaDir={1}
        shadowsEnabled={shadowsEnabled}
      />

      {/* ===================== 2. VỊNH BÃI TẮM CÁT VÀNG BỜ NAM (x = -21..17, z = 64..96) ===================== */}
      <group position={[0, 0, 24.0]}>
        {/* Vịnh cát vàng lấn nhẹ vào bờ Nam kết nối liền mạch xuống bậc thang biển */}
        <mesh
          position={[-2.0, 0.021, 58.6]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[37.6, 18.4]} />
          <meshStandardMaterial color="#F8E7BD" roughness={0.82} />
        </mesh>

        {/* Bậc Thang Đá Travertine & Gỗ Tếch thoải rộng 38m dẫn thẳng xuống bãi cát sát mép sóng */}
        {[
          [0, -0.14, 68.15, 38.0, 0.26, 0.85, "#EDE0CE"],
          [0, -0.34, 68.85, 38.0, 0.26, 0.85, "#E5D4BC"],
          [0, -0.54, 69.55, 38.0, 0.26, 0.85, "#DBC6A8"],
          [0, -0.72, 70.25, 38.0, 0.22, 0.9, "#F3DDA9"],
        ].map(([sx, sy, sz, sw, sh, sd, scol], idx) => (
          <mesh
            key={`bstep-${idx}`}
            position={[-2.0 + (sx as number), sy as number, sz as number]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <boxGeometry args={[sw as number, sh as number, sd as number]} />
            <meshStandardMaterial color={scol as string} roughness={0.72} />
          </mesh>
        ))}

        {/* Đài Vọng Cảnh Sàn Gỗ Vươn Ra Sóng Biển (x = -17.5, z = 66..73.8) */}
        <group position={[-17.5, 0, 69.6]}>
          <mesh
            position={[0, 0.14, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <boxGeometry args={[6.4, 0.22, 8.6]} />
            <meshStandardMaterial color="#B58052" roughness={0.65} />
          </mesh>
          {/* Lan can kính cường lực trong trẻo cuối đài ngắm sóng */}
          <mesh position={[0, 0.62, 4.2]}>
            <boxGeometry args={[6.2, 0.78, 0.08]} />
            <meshPhysicalMaterial
              color="#E0F2FE"
              transparent
              opacity={0.42}
              roughness={0.1}
              clearcoat={1}
            />
          </mesh>
          {[-2.8, 2.8].map((px) =>
            [-2.4, 1.2, 3.8].map((pz, pi) => (
              <mesh key={`ovw-${px}-${pi}`} position={[px, -0.55, pz]}>
                <cylinderGeometry args={[0.14, 0.16, 1.3, 8]} />
                <meshStandardMaterial color="#6D4C3D" roughness={0.78} />
              </mesh>
            ))
          )}
          <SpritePillLabel
            position={[0, 2.15, 2.2]}
            text="🌊 Bãi Biển Vịnh Ngọc & Đài Ngắm Sóng"
            subtext="Dạo cát vàng · Ngắm sóng vỗ 360°"
            borderHex="#2DD4BF"
            scaleX={3.4}
          />
        </group>

        {/* 6 Bộ Dù Bãi Biển Sắc Màu & Đôi Ghế Dài Tắm Nắng (cả trên bãi cát cao lẫn sát mép sóng) */}
        <BeachUmbrellaLoungeSet3D
          position={[-9.5, 0.02, 56.5]}
          rotationY={0.12}
          canopyHex="#FB7185"
          shadowsEnabled={shadowsEnabled}
        />
        <BeachUmbrellaLoungeSet3D
          position={[-2.0, 0.02, 55.8]}
          rotationY={0}
          canopyHex="#0EA5E9"
          shadowsEnabled={shadowsEnabled}
        />
        <BeachUmbrellaLoungeSet3D
          position={[5.5, 0.02, 56.5]}
          rotationY={-0.12}
          canopyHex="#F59E0B"
          shadowsEnabled={shadowsEnabled}
        />
        <BeachUmbrellaLoungeSet3D
          position={[-7.0, -0.78, 71.2]}
          rotationY={0.05}
          canopyHex="#14B8A6"
          shadowsEnabled={shadowsEnabled}
        />
        <BeachUmbrellaLoungeSet3D
          position={[3.5, -0.78, 71.2]}
          rotationY={-0.06}
          canopyHex="#F43F5E"
          shadowsEnabled={shadowsEnabled}
        />
        {/* Dù tắm nắng bên Bãi Cát Đông */}
        <BeachUmbrellaLoungeSet3D
          position={[118.4, -0.78, 19.0]}
          rotationY={Math.PI / 2}
          canopyHex="#38BDF8"
          shadowsEnabled={shadowsEnabled}
        />

        {/* Giá Cắm 4 Ván Lướt Sóng Sắc Màu Nhiệt Đới (x = -12.8, z = 62.2) */}
        <group position={[-12.8, 0.02, 62.2]}>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[3.4, 0.16, 0.7]} />
            <meshStandardMaterial color="#9C6B43" roughness={0.7} />
          </mesh>
          {[
            [-1.1, "#22D3EE", 0.14],
            [-0.36, "#FB7185", -0.08],
            [0.38, "#FACC15", 0.1],
            [1.12, "#34D399", -0.12],
          ].map(([bx, bcol, tilt], bi) => (
            <mesh
              key={`surf-${bi}`}
              position={[bx as number, 1.15, 0]}
              rotation={[-0.18, 0, tilt as number]}
              castShadow={shadowsEnabled}
            >
              <capsuleGeometry args={[0.24, 1.55, 4, 10]} />
              <meshStandardMaterial
                color={bcol as string}
                roughness={0.28}
                metalness={0.12}
              />
            </mesh>
          ))}
        </group>

        {/* Lâu Đài Cát Vàng Khổng Lồ 3D trên bãi biển (x = 7.5, z = 63.2) */}
        <group position={[7.5, 0.02, 63.2]}>
          <mesh position={[0, 0.24, 0]}>
            <cylinderGeometry args={[1.15, 1.45, 0.48, 12]} />
            <meshStandardMaterial color="#E9C88B" roughness={0.85} />
          </mesh>
          {[
            [-0.75, -0.75],
            [0.75, -0.75],
            [-0.75, 0.75],
            [0.75, 0.75],
          ].map(([tx, tz], ti) => (
            <group key={`sc-${ti}`} position={[tx, 0, tz]}>
              <mesh position={[0, 0.55, 0]}>
                <cylinderGeometry args={[0.28, 0.34, 0.75, 10]} />
                <meshStandardMaterial color="#DFBA79" roughness={0.85} />
              </mesh>
              <mesh position={[0, 1.08, 0]}>
                <coneGeometry args={[0.34, 0.42, 10]} />
                <meshStandardMaterial color="#D4A359" roughness={0.82} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.85, 0]}>
            <cylinderGeometry args={[0.42, 0.52, 0.95, 12]} />
            <meshStandardMaterial color="#E4C182" roughness={0.84} />
          </mesh>
          <mesh position={[0, 1.52, 0]}>
            <coneGeometry args={[0.5, 0.58, 12]} />
            <meshStandardMaterial color="#F43F5E" roughness={0.6} />
          </mesh>
        </group>

        {/* Chòi Cứu Hộ Bãi Biển Trắng-Đỏ Kiểu Miami Baywatch (x = 13.2, z = 59.8) */}
        <group position={[13.2, 0.02, 59.8]} rotation={[0, -0.28, 0]}>
          {[
            [-0.85, -0.85],
            [0.85, -0.85],
            [-0.85, 0.85],
            [0.85, 0.85],
          ].map(([lx, lz], li) => (
            <mesh key={`lg-${li}`} position={[lx, 0.95, lz]}>
              <cylinderGeometry args={[0.08, 0.1, 1.9, 8]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.5} />
            </mesh>
          ))}
          <mesh position={[0, 1.92, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[2.3, 0.16, 2.3]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.55} />
          </mesh>
          <mesh position={[0, 2.75, -0.1]} castShadow={shadowsEnabled}>
            <boxGeometry args={[1.75, 1.5, 1.65]} />
            <meshStandardMaterial color="#FAF8F5" roughness={0.48} />
          </mesh>
          <mesh position={[0, 2.85, 0.74]}>
            <boxGeometry args={[1.35, 0.65, 0.05]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.18} metalness={0.4} />
          </mesh>
          <mesh position={[0, 3.78, -0.05]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[1.65, 0.72, 4]} />
            <meshStandardMaterial color="#EF4444" roughness={0.48} />
          </mesh>
        </group>
      </group>

      {/* ===================== 3. ĐÀI VỌNG CẢNH BÁN NGUYỆT CUỐI TRỤC ĐẠI LỘ BẮC & ĐÔNG ===================== */}
      {[
        { pos: [0, 0, -92.2] as [number, number, number], rot: Math.PI },
        { pos: [116.2, 0, 0] as [number, number, number], rot: Math.PI / 2 },
      ].map(({ pos, rot }, idx) => (
        <group key={`belvedere-${idx}`} position={pos} rotation={[0, rot, 0]}>
          <mesh
            position={[0, 0.05, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <circleGeometry args={[5.8, 24, 0, Math.PI]} />
            <meshStandardMaterial color="#F5EFE6" roughness={0.62} />
          </mesh>
          <mesh
            position={[0, 0.062, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[3.6, 4.2, 24, 1, 0, Math.PI]} />
            <meshBasicMaterial
              color="#38BDF8"
              polygonOffset
              polygonOffsetFactor={-2}
              polygonOffsetUnits={-2}
            />
          </mesh>
        </group>
      ))}

      {/* ===================== 4. BỐN MŨI ĐẢO PHONG CẢNH: HẢI ĐĂNG · CHÒI HOÀNG HÔN · GHỀNH ĐÁ SAN HÔ ===================== */}
      {/* 4A. MŨI ĐÔNG-BẮC: NGỌN HẢI ĐĂNG BỜ ĐÔNG CODELUMA (x = 109.5, z = -84.5) */}
      <group position={[109.5, 0, -84.5]}>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[3.2, 3.6, 0.5, 16]} />
          <meshStandardMaterial color="#E5DACE" roughness={0.7} />
        </mesh>
        <mesh position={[0, 4.6, 0]} castShadow={shadowsEnabled}>
          <cylinderGeometry args={[1.15, 1.95, 8.4, 16]} />
          <meshStandardMaterial color="#FAF8F5" roughness={0.45} />
        </mesh>
        {[2.1, 4.9, 7.5].map((hy, hi) => (
          <mesh key={`lh-band-${hi}`} position={[0, hy, 0]}>
            <cylinderGeometry
              args={[1.68 - hi * 0.2, 1.8 - hi * 0.2, 1.25, 16]}
            />
            <meshStandardMaterial color="#EF4444" roughness={0.46} />
          </mesh>
        ))}
        {/* Ban công quan sát & Buồng đèn pha Hải Đăng xoay êm */}
        <mesh position={[0, 8.9, 0]}>
          <cylinderGeometry args={[1.55, 1.35, 0.24, 16]} />
          <meshStandardMaterial color="#1E293B" roughness={0.4} />
        </mesh>
        <mesh position={[0, 9.75, 0]}>
          <cylinderGeometry args={[0.98, 0.98, 1.45, 14]} />
          <meshStandardMaterial
            color="#FEF3C7"
            emissive="#FACC15"
            emissiveIntensity={isEvening ? 1.9 : 0.85}
          />
        </mesh>
        <group ref={lighthouseBeamRef} position={[0, 9.75, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.24, 0.24, 2.25, 10]} />
            <meshStandardMaterial
              color="#FFFBEB"
              emissive="#FDE047"
              emissiveIntensity={2.0}
            />
          </mesh>
        </group>
        <mesh position={[0, 11.05, 0]}>
          <coneGeometry args={[1.32, 1.35, 16]} />
          <meshStandardMaterial color="#DC2626" roughness={0.42} />
        </mesh>
        <SpritePillLabel
          position={[0, 12.6, 0]}
          text="🗼 Hải Đăng Mũi Đông-Bắc"
          subtext="Ngọn đèn dẫn lối đội tàu 360°"
          borderHex="#EF4444"
          scaleX={2.9}
        />
      </group>

      {/* 4B. MŨI ĐÔNG-NAM: CHÒI VỌNG CẢNH HOÀNG HÔN ĐỊA TRUNG HẢI (x = 108.5, z = 83.5) */}
      <group position={[108.5, 0, 83.5]}>
        <mesh
          position={[0, 0.18, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <cylinderGeometry args={[3.9, 4.3, 0.36, 16]} />
          <meshStandardMaterial color="#F5EFE6" roughness={0.58} />
        </mesh>
        {/* 6 cột tròn La Mã trắng nâng mái vòm ngói san hô */}
        {Array.from({ length: 6 }, (_, ci) => {
          const ang = (ci / 6) * Math.PI * 2;
          return (
            <mesh
              key={`gaz-col-${ci}`}
              position={[Math.cos(ang) * 3.1, 1.75, Math.sin(ang) * 3.1]}
              castShadow={shadowsEnabled}
            >
              <cylinderGeometry args={[0.16, 0.19, 2.8, 10]} />
              <meshStandardMaterial color="#FAF8F5" roughness={0.45} />
            </mesh>
          );
        })}
        <mesh position={[0, 3.25, 0]}>
          <cylinderGeometry args={[3.55, 3.55, 0.24, 16]} />
          <meshStandardMaterial color="#F5EFE6" roughness={0.5} />
        </mesh>
        <mesh position={[0, 4.15, 0]} castShadow={shadowsEnabled}>
          <coneGeometry args={[3.85, 1.65, 16]} />
          <meshStandardMaterial color="#E07A5F" roughness={0.52} />
        </mesh>
        <mesh position={[0, 2.85, 0]}>
          <sphereGeometry args={[0.28, 12, 12]} />
          <meshStandardMaterial
            color="#FEF3C7"
            emissive="#F59E0B"
            emissiveIntensity={isEvening ? 1.8 : 0.9}
          />
        </mesh>
        <SpritePillLabel
          position={[0, 5.55, 0]}
          text="🌅 Chòi Vọng Cảnh Hoàng Hôn"
          subtext="Ngắm Du Thuyền & Biển Chiều"
          borderHex="#F97316"
          scaleX={3.0}
        />
      </group>

      {/* 4C. GHỀNH ĐÁ TỰ NHIÊN BỐN MŨI ĐẢO (nhô từ triền cát vàng xuống làn sóng bạc đầu) */}
      <CoastalRockCluster3D
        position={[-118.2, -0.92, -93.5]}
        scale={1.35}
        rotationY={0.6}
      />
      <CoastalRockCluster3D
        position={[118.4, -0.92, -93.2]}
        scale={1.28}
        rotationY={-0.8}
      />
      <CoastalRockCluster3D
        position={[-118.5, -0.92, 93.2]}
        scale={1.3}
        rotationY={2.1}
      />
      <CoastalRockCluster3D
        position={[118.2, -0.92, 93.4]}
        scale={1.22}
        rotationY={-2.3}
      />
      <CoastalRockCluster3D
        position={[-111.5, 0.02, -86.5]}
        scale={0.95}
        rotationY={0.4}
      />

      {/* ===================== 5. RẶNG DỪA NHIỆT ĐỚI, ĐÈN CẦU ĐÔI & GHẾ GỖ NGẮM BIỂN ===================== */}
      {coastalPalms.map(([px, py, pz, yaw, sc], idx) => (
        <RealisticPalmTree3D
          key={`coast-palm-${idx}`}
          position={[px, py, pz]}
          leanYaw={yaw}
          scale={sc}
          shadowsEnabled={shadowsEnabled}
        />
      ))}

      {boulevardLamps.map(([lx, lz, axis], idx) => (
        <OceanBoulevardLamp
          key={`blamp-${idx}`}
          x={lx}
          z={lz}
          axis={axis}
          isEvening={isEvening}
          shadowsEnabled={shadowsEnabled}
        />
      ))}

      {coastalBenches.map(([bx, bz, rot], idx) => (
        <group
          key={`cbench-${idx}`}
          position={[bx, 0.02, bz]}
          rotation={[0, rot, 0]}
        >
          <mesh position={[0, 0.26, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[2.1, 0.1, 0.56]} />
            <meshStandardMaterial color="#B07D52" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.56, -0.24]}>
            <boxGeometry args={[2.1, 0.42, 0.08]} />
            <meshStandardMaterial color="#B07D52" roughness={0.65} />
          </mesh>
          {[-0.82, 0.82].map((lx) => (
            <mesh key={lx} position={[lx, 0.14, 0]}>
              <boxGeometry args={[0.12, 0.28, 0.5]} />
              <meshStandardMaterial color="#334155" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
});
