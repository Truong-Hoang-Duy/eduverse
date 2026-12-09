"use client";

import { useFrame } from "@react-three/fiber";
import { memo, type MutableRefObject, useMemo, useRef } from "react";
import * as THREE from "three";

import {
  HYDROTHERMAL_OXYGEN_VENTS,
  OCEAN_SEABED_Y,
  UNDERWATER_MEGAFAUNA,
  UNDERWATER_RELICS,
  type UnderwaterMegafaunaDef,
  type UnderwaterRelicDef,
} from "@/lib/classroom3d/ocean-diving";

import { SpritePillLabel } from "./sprite-label-3d";

const SCHOOL_FISH_COUNT = 160;

/**
 * THẾ GIỚI ĐÁY ĐẠI DƯƠNG 3D CODELUMA (60–144 FPS, bọc `React.memo`):
 * - Thềm Đá San Hô Chân Đảo + Đáy Cát Vàng Lam Ngọc (`y = -8.6`) hỗ trợ Click-to-Swim.
 * - 6 Quần xã Đáy Biển: Vườn San Hô Phát Quang + Sò Ngọc Trai, Đền Cổ Atlantis, Xác Tàu Đắm Galleon,
 *   Thung Lũng Cá Voi Xanh 9m & Cá Đuối Manta, Rừng Sứa Pha Lê, Trạm Nghiên Cứu Ngầm Nautilus & 4 Mạch Oxy.
 * - 160 Cá Nhiệt Đới Bơi Theo Đàn (`1` `THREE.InstancedMesh` = 1 Draw Call) + 8 Cổ Vật Tri Thức Đáy Biển.
 */
export const OceanUnderwater3D = memo(function OceanUnderwater3D({
  islandWidth,
  islandDepth,
  isUnderwaterView,
  collectedRelicIds,
  scannedMegafaunaIds,
  liveMegafaunaRef,
  onSeabedClick,
  onCollectRelic,
  onScanMegafauna,
}: {
  islandWidth: number;
  islandDepth: number;
  isUnderwaterView: boolean;
  collectedRelicIds: string[];
  scannedMegafaunaIds: string[];
  liveMegafaunaRef?: MutableRefObject<
    Record<string, { x: number; y: number; z: number }>
  >;
  onSeabedClick?: (point: THREE.Vector3) => void;
  onCollectRelic?: (relic: UnderwaterRelicDef) => void;
  onScanMegafauna?: (mega: UnderwaterMegafaunaDef) => void;
}) {
  const fishMeshRef = useRef<THREE.InstancedMesh>(null);
  const whaleRef = useRef<THREE.Group>(null);
  const whaleTailRef = useRef<THREE.Group>(null);
  const mantaRefs = useRef<(THREE.Group | null)[]>([]);
  const turtleRef = useRef<THREE.Group>(null);
  const dolphinRef = useRef<THREE.Group>(null);
  const octopusRef = useRef<THREE.Group>(null);
  const jellyRefs = useRef<(THREE.Group | null)[]>([]);
  const bubbleRefs = useRef<(THREE.Group | null)[]>([]);
  const relicRefs = useRef<(THREE.Group | null)[]>([]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const fishColorInitRef = useRef(false);

  const fishSeeds = useMemo(() => {
    const centers = [
      [-4, 122],
      [128, 110],
      [-128, 112],
      [-144, -20],
      [144, -18],
      [12, -126],
      [178, -46], // Rạn san hô Hoàng Sa
      [175, 146], // Rạn san hô Trường Sa
    ];
    return Array.from({ length: SCHOOL_FISH_COUNT }, (_, i) => {
      const [cx, cz] = centers[i % centers.length];
      return {
        cx,
        cz,
        radius: 3.2 + (i % 9) * 1.45,
        yBase: -7.5 + (i % 6) * 0.72,
        speed: (0.42 + (i % 5) * 0.11) * (i % 2 === 0 ? 1 : -1),
        phase: i * 0.57,
        scale: 0.24 + (i % 4) * 0.06,
      };
    });
  }, []);

  const kelpClusters = useMemo(
    () => [
      [-18, 118],
      [12, 124],
      [120, 104],
      [136, 116],
      [-120, 118],
      [-136, 104],
      [-138, -12],
      [140, -10],
      [4, -122],
      [22, -130],
      [56, 110],
      [-54, 114],
    ],
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    // 1) 160 Cá Nhiệt Đới Bơi Theo Đàn (1 Draw Call duy nhất!)
    if (fishMeshRef.current) {
      if (!fishColorInitRef.current) {
        const palette = [
          new THREE.Color("#FB923C"),
          new THREE.Color("#38BDF8"),
          new THREE.Color("#FACC15"),
          new THREE.Color("#F472B6"),
          new THREE.Color("#34D399"),
        ];
        for (let i = 0; i < SCHOOL_FISH_COUNT; i += 1) {
          fishMeshRef.current.setColorAt(i, palette[i % palette.length]);
        }
        if (fishMeshRef.current.instanceColor) {
          fishMeshRef.current.instanceColor.needsUpdate = true;
        }
        fishColorInitRef.current = true;
      }

      for (let i = 0; i < SCHOOL_FISH_COUNT; i += 1) {
        const s = fishSeeds[i];
        const ang = t * s.speed + s.phase;
        const fx = s.cx + Math.cos(ang) * s.radius;
        const fz = s.cz + Math.sin(ang) * s.radius;
        const fy = s.yBase + Math.sin(t * 2.2 + s.phase) * 0.26;
        dummy.position.set(fx, fy, fz);
        dummy.rotation.set(
          0,
          -ang + (s.speed > 0 ? 0 : Math.PI),
          Math.sin(t * 9 + s.phase) * 0.14
        );
        dummy.scale.set(s.scale * 0.7, s.scale * 0.9, s.scale * 2.1);
        dummy.updateMatrix();
        fishMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      fishMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // 2) Cá Voi Xanh Đại Dương 9m bơi vòng uy nghi
    if (whaleRef.current) {
      const wAng = t * 0.16;
      const wx = -114 + Math.cos(wAng) * 16;
      const wz = -20 + Math.sin(wAng) * 14;
      const wy = -4.9 + Math.sin(t * 0.8) * 0.45;
      whaleRef.current.position.set(wx, wy, wz);
      whaleRef.current.rotation.y = -wAng;
      if (liveMegafaunaRef) {
        liveMegafaunaRef.current["mega-blue-whale"] = { x: wx, y: wy, z: wz };
      }
    }
    if (whaleTailRef.current) {
      whaleTailRef.current.rotation.x = Math.sin(t * 2.1) * 0.28;
    }

    // 3) 3 Cá Đuối Manta lượn cánh mềm mại
    mantaRefs.current.forEach((manta, idx) => {
      if (!manta) return;
      const mAng = -t * 0.28 + idx * 2.1;
      const mx = -98 + Math.cos(mAng) * (10 + idx * 3);
      const mz = -6 + Math.sin(mAng) * (9 + idx * 2.5);
      const my = -5.6 + idx * 0.55 + Math.sin(t * 1.7 + idx) * 0.3;
      manta.position.set(mx, my, mz);
      manta.rotation.y = -mAng + Math.PI;
      manta.rotation.z = Math.sin(t * 2.4 + idx) * 0.14;
      if (idx === 0 && liveMegafaunaRef) {
        liveMegafaunaRef.current["mega-manta-ray"] = { x: mx, y: my, z: mz };
      }
    });

    // 4) Rùa Biển Xanh, Cá Heo Sonar & Bạch Tuộc Khổng Lồ
    if (turtleRef.current) {
      const a = t * 0.24;
      const tx = -8 + Math.cos(a) * 8.5;
      const tz = 92 + Math.sin(a) * 7.5;
      const ty = -6.4 + Math.sin(t * 1.4) * 0.25;
      turtleRef.current.position.set(tx, ty, tz);
      turtleRef.current.rotation.y = -a;
      if (liveMegafaunaRef) {
        liveMegafaunaRef.current["mega-ancient-turtle"] = { x: tx, y: ty, z: tz };
      }
    }

    if (dolphinRef.current) {
      const a = t * 0.48;
      const dx = 90 + Math.cos(a) * 10;
      const dz = 78 + Math.sin(a) * 9;
      const dy = -5.3 + Math.sin(t * 2.6) * 0.55;
      dolphinRef.current.position.set(dx, dy, dz);
      dolphinRef.current.rotation.y = -a;
      if (liveMegafaunaRef) {
        liveMegafaunaRef.current["mega-sonar-dolphin"] = { x: dx, y: dy, z: dz };
      }
    }

    if (octopusRef.current) {
      const oy = -7.3 + Math.sin(t * 1.9) * 0.25;
      octopusRef.current.position.y = oy;
      octopusRef.current.rotation.y = Math.sin(t * 0.8) * 0.4;
      if (liveMegafaunaRef) {
        liveMegafaunaRef.current["mega-kraken-octopus"] = {
          x: -92,
          y: oy,
          z: 84,
        };
      }
    }

    // 5) 10 Sứa Pha Lê Phát Quang nhấp nhô co giãn
    jellyRefs.current.forEach((jelly, idx) => {
      if (!jelly) return;
      const pulse = 1 + Math.sin(t * 2.6 + idx * 0.8) * 0.14;
      const jy = -6.2 + (idx % 3) * 0.85 + Math.sin(t * 1.3 + idx) * 0.55;
      jelly.position.y = jy;
      jelly.scale.set(pulse, 2 - pulse, pulse);
      if (idx === 0 && liveMegafaunaRef) {
        liveMegafaunaRef.current["mega-emperor-jelly"] = {
          x: 114,
          y: jy,
          z: -18,
        };
      }
    });

    // 6) Cột Bong Bóng Khí Nhiệt Thủy bay lên mặt nước & Cổ vật xoay
    bubbleRefs.current.forEach((bGroup, idx) => {
      if (!bGroup) return;
      bGroup.children.forEach((child, bi) => {
        child.position.y = ((t * 2.3 + bi * 1.4 + idx * 0.7) % 6.8);
      });
    });

    relicRefs.current.forEach((r, idx) => {
      if (!r) return;
      r.rotation.y = t * 1.6 + idx;
      r.position.y = OCEAN_SEABED_Y + 1.15 + Math.sin(t * 2.5 + idx) * 0.2;
    });
  });

  const whaleMeta = UNDERWATER_MEGAFAUNA[0];
  const mantaMeta = UNDERWATER_MEGAFAUNA[1];
  const turtleMeta = UNDERWATER_MEGAFAUNA[2];
  const jellyMeta = UNDERWATER_MEGAFAUNA[3];
  const octopusMeta = UNDERWATER_MEGAFAUNA[4];
  const dolphinMeta = UNDERWATER_MEGAFAUNA[5];

  return (
    <group>
      {/* 1. ĐÁY ĐẠI DƯƠNG CÁT SAN HÔ & THỀM ĐÁ CHÂN ĐẢO (Click-to-Swim trực tiếp khi đang lặn!) */}
      <mesh
        position={[0, OCEAN_SEABED_Y, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={
          isUnderwaterView && onSeabedClick
            ? (e) => {
                e.stopPropagation();
                onSeabedClick(e.point.clone());
              }
            : undefined
        }
      >
        <circleGeometry args={[395, 60]} />
        <meshStandardMaterial
          color={isUnderwaterView ? "#1A6B82" : "#114D66"}
          roughness={0.85}
        />
      </mesh>

      {/* Thềm Đá San Hô Chân Đảo Chính (nối từ đáy biển y = -8.6 lên bãi cát y = -1.25 để đảo không lơ lửng!) */}
      <mesh position={[0, -4.95, 0]}>
        <boxGeometry args={[islandWidth + 9.6, 7.3, islandDepth + 9.6]} />
        <meshStandardMaterial color="#3B6E75" roughness={0.88} />
      </mesh>

      {/* Vòng Vân Nắng Caustics Lung Linh Trên Đáy Cát Tại 6 Quần Xã */}
      {[
        [-4, 122, "#22D3EE", 18],
        [128, 110, "#38BDF8", 17],
        [-128, 112, "#F59E0B", 16],
        [-146, -20, "#60A5FA", 19],
        [146, -18, "#EC4899", 16],
        [12, -128, "#10B981", 17],
      ].map(([cx, cz, col, rad], idx) => (
        <group key={`caustic-${idx}`} position={[Number(cx), OCEAN_SEABED_Y + 0.04, Number(cz)]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[Number(rad), 32]} />
            <meshBasicMaterial
              color={String(col)}
              transparent
              opacity={isUnderwaterView ? 0.22 : 0.1}
              depthWrite={false}
            />
          </mesh>
          {/* Luồng nắng đại dương chiếu xuyên từ mặt sóng xuống đáy biển */}
          {isUnderwaterView && (
            <mesh position={[0, 3.7, 0]}>
              <cylinderGeometry args={[2.2, 6.8, 7.2, 16, 1, true]} />
              <meshBasicMaterial
                color="#7DD3FC"
                transparent
                opacity={0.07}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          )}
        </group>
      ))}

      {/* Rừng Rong Biển Kelp Xanh Ngọc Đung Đưa */}
      {kelpClusters.map(([kx, kz], idx) => (
        <group key={`kelp-${idx}`} position={[kx, OCEAN_SEABED_Y, kz]}>
          {[-0.8, 0, 0.9].map((ox, si) => (
            <mesh
              key={si}
              position={[ox, 1.8 + si * 0.4, (si - 1) * 0.7]}
              rotation={[0.08 * (si - 1), 0, 0.1 * (si - 1)]}
            >
              <cylinderGeometry args={[0.1, 0.22, 3.6 + si * 0.8, 7]} />
              <meshStandardMaterial
                color="#10B981"
                emissive="#059669"
                emissiveIntensity={0.25}
                roughness={0.6}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* 2. QUẦN XÃ #1 — 🪸 VƯỜN SAN HÔ PHÁT QUANG & SÒ NGỌC TRAI VỊNH NAM (x = -4, z = 122) */}
      <group position={[-4, OCEAN_SEABED_Y, 122]}>
        {[
          [-6, -3, "#FB7185", 2.4],
          [-2.5, 4, "#22D3EE", 2.8],
          [3.5, -4, "#FACC15", 2.2],
          [7.5, 2.5, "#C084FC", 2.6],
          [0, -6.5, "#34D399", 2.3],
          [11, 5, "#F472B6", 2.5],
        ].map(([cx, cz, col, h], idx) => (
          <group key={`coral-${idx}`} position={[Number(cx), 0, Number(cz)]}>
            <mesh position={[0, Number(h) * 0.45, 0]}>
              <dodecahedronGeometry args={[Number(h) * 0.52, 1]} />
              <meshStandardMaterial
                color={String(col)}
                emissive={String(col)}
                emissiveIntensity={0.48}
                roughness={0.45}
              />
            </mesh>
            {[-0.6, 0.6].map((bx, bi) => (
              <mesh
                key={bi}
                position={[bx, Number(h) * 0.85, 0]}
                rotation={[0, 0, bx * -0.45]}
              >
                <coneGeometry args={[0.38, Number(h) * 0.75, 7]} />
                <meshStandardMaterial
                  color={String(col)}
                  emissive={String(col)}
                  emissiveIntensity={0.6}
                />
              </mesh>
            ))}
          </group>
        ))}

        {/* Sò Ngọc Trai Khổng Lồ Hé Mở */}
        <group position={[0, 0.35, 0.5]}>
          <mesh rotation={[0.15, 0, 0]}>
            <cylinderGeometry args={[1.35, 1.05, 0.35, 16]} />
            <meshStandardMaterial color="#FBCFE8" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.65, -0.75]} rotation={[-0.78, 0, 0]}>
            <cylinderGeometry args={[1.35, 1.1, 0.25, 16]} />
            <meshStandardMaterial color="#F472B6" roughness={0.38} />
          </mesh>
          <mesh position={[0, 0.42, 0.1]}>
            <sphereGeometry args={[0.38, 16, 16]} />
            <meshStandardMaterial
              color="#FFFFFF"
              emissive="#FDE047"
              emissiveIntensity={1.2}
              roughness={0.08}
            />
          </mesh>
        </group>

        {isUnderwaterView && (
          <SpritePillLabel
            position={[0, 4.6, 0]}
            text="🪸 Vườn San Hô Vịnh Nam"
            subtext="Sò Ngọc Trai & Rạn San Hô Sáng"
            borderHex="#22D3EE"
            scaleX={3.3}
            scaleY={0.82}
          />
        )}
      </group>

      {/* 3. QUẦN XÃ #2 — 🏛️ THÀNH PHỐ CỔ ATLANTIS MÃ NGUỒN (x = 128, z = 110) */}
      <group position={[128, OCEAN_SEABED_Y, 110]}>
        {/* Nền Đền Đá Cẩm Thạch Bậc Thang */}
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[9.5, 10.6, 0.6, 24]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.55} />
        </mesh>
        {/* 6 Cột Đá Hy Lạp Cổ Đại & Cổng Vòm */}
        {Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2;
          const h = i === 2 ? 2.6 : 4.4;
          return (
            <group
              key={`col-${i}`}
              position={[Math.cos(a) * 6.8, 0.6, Math.sin(a) * 6.8]}
            >
              <mesh position={[0, h / 2, 0]}>
                <cylinderGeometry args={[0.48, 0.56, h, 12]} />
                <meshStandardMaterial color="#E2E8F0" roughness={0.5} />
              </mesh>
            </group>
          );
        })}
        {/* Khối Tinh Thể Cổ Tự Atlantis Phát Sáng Giữa Đền */}
        <mesh position={[0, 2.4, 0]}>
          <octahedronGeometry args={[1.25, 0]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#22D3EE"
            emissiveIntensity={1.4}
            metalness={0.3}
            roughness={0.15}
          />
        </mesh>
        {isUnderwaterView && (
          <SpritePillLabel
            position={[0, 5.5, 0]}
            text="🏛️ Đền Cổ Atlantis"
            subtext="Di tích Mã Nguồn Đáy Biển"
            borderHex="#38BDF8"
            scaleX={3.2}
            scaleY={0.82}
          />
        )}
      </group>

      {/* 4. QUẦN XÃ #3 — 🚢 XÁC TÀU ĐẮM GALLEON KHO BÁU (x = -128, z = 112) */}
      <group position={[-128, OCEAN_SEABED_Y, 112]} rotation={[0.12, 0.45, -0.22]}>
        {/* Thân Tàu Gỗ Hải Tặc Cổ Đắm Nghiêng */}
        <mesh position={[0, 1.35, 0]}>
          <boxGeometry args={[4.4, 2.4, 11.5]} />
          <meshStandardMaterial color="#5C3A21" roughness={0.82} />
        </mesh>
        <mesh position={[0, 2.8, -3.5]}>
          <boxGeometry args={[4.2, 1.5, 3.6]} />
          <meshStandardMaterial color="#4A2E1B" roughness={0.85} />
        </mesh>
        {/* Cột Buồm Gãy & Mỏ Neo Sắt */}
        <mesh position={[0, 4.1, 1.2]} rotation={[0.35, 0, 0.18]}>
          <cylinderGeometry args={[0.18, 0.28, 6.2, 10]} />
          <meshStandardMaterial color="#3E2723" roughness={0.85} />
        </mesh>
        {isUnderwaterView && (
          <SpritePillLabel
            position={[0, 5.8, 0]}
            text="🚢 Tàu Đắm Galleon Cổ"
            subtext="Kho báu Hải Tặc Đại Dương"
            borderHex="#F59E0B"
            scaleX={3.2}
            scaleY={0.82}
          />
        )}
      </group>

      {/* 5. QUẦN XÃ #6 — 🫧 TRẠM NGHIÊN CỨU NGẦM NAUTILUS (x = 12, z = -128) */}
      <group position={[12, OCEAN_SEABED_Y, -128]}>
        <mesh position={[0, 0.4, 0]}>
          <cylinderGeometry args={[7.2, 7.8, 0.8, 24]} />
          <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.35} />
        </mesh>
        {/* Vòm Kính Trạm Ngầm Tỏa Ánh Sáng Ấm */}
        <mesh position={[0, 0.8, 0]}>
          <sphereGeometry args={[5.4, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshPhysicalMaterial
            color="#38BDF8"
            emissive="#0284C7"
            emissiveIntensity={0.45}
            transparent
            opacity={0.48}
            roughness={0.1}
          />
        </mesh>
        <mesh position={[0, 1.8, 0]}>
          <cylinderGeometry args={[2.2, 2.2, 1.6, 16]} />
          <meshStandardMaterial
            color="#FEF08A"
            emissive="#F59E0B"
            emissiveIntensity={0.95}
          />
        </mesh>
        {isUnderwaterView && (
          <SpritePillLabel
            position={[0, 6.8, 0]}
            text="🫧 Trạm Ngầm Nautilus"
            subtext="Nạp đầy 100% Oxy miễn phí!"
            borderHex="#10B981"
            scaleX={3.3}
            scaleY={0.82}
          />
        )}
      </group>

      {/* 6. BỐN MẠCH BONG BÓNG KHÍ OXY NHIỆT THỦY (+100% DƯỠNG KHÍ KHI BƠI QUA!) */}
      {HYDROTHERMAL_OXYGEN_VENTS.map((vent, idx) => (
        <group key={vent.id} position={[vent.x, OCEAN_SEABED_Y, vent.z]}>
          <mesh position={[0, 0.45, 0]}>
            <coneGeometry args={[1.25, 0.95, 12]} />
            <meshStandardMaterial color="#334155" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.92, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.55, 16]} />
            <meshBasicMaterial color="#38BDF8" />
          </mesh>
          <group
            ref={(el) => {
              bubbleRefs.current[idx] = el;
            }}
            position={[0, 1.0, 0]}
          >
            {[0, 1, 2, 3, 4].map((bi) => (
              <mesh
                key={bi}
                position={[
                  Math.sin(bi * 2.1) * 0.35,
                  bi * 1.2,
                  Math.cos(bi * 2.1) * 0.35,
                ]}
              >
                <sphereGeometry args={[0.18 + (bi % 2) * 0.08, 10, 10]} />
                <meshBasicMaterial
                  color="#E0F2FE"
                  transparent
                  opacity={0.68}
                />
              </mesh>
            ))}
          </group>
          {isUnderwaterView && (
            <SpritePillLabel
              position={[0, 3.2, 0]}
              text="🫧 Mạch Khí Oxy Sạch"
              subtext="Bơi qua để nạp 100% Oxy"
              borderHex="#38BDF8"
              scaleX={2.6}
              scaleY={0.7}
            />
          )}
        </group>
      ))}

      {/* 7. HỆ SINH THÁI ĐỘNG VẬT ĐẠI DƯƠNG 60 FPS (160 CÁ + CÁ VOI XANH + CÁ ĐUỐI + RÙA + SỨA + BẠCH TUỘC + CÁ HEO) */}
      <instancedMesh
        ref={fishMeshRef}
        args={[undefined, undefined, SCHOOL_FISH_COUNT]}
        frustumCulled={false}
      >
        <octahedronGeometry args={[0.5, 1]} />
        <meshStandardMaterial roughness={0.35} metalness={0.15} />
      </instancedMesh>

      {/* 🐋 Cá Voi Xanh Đại Dương Dài 9m */}
      <group
        ref={whaleRef}
        position={[-114, -4.9, -20]}
        onClick={
          isUnderwaterView && onScanMegafauna
            ? (e) => {
                e.stopPropagation();
                onScanMegafauna(whaleMeta);
              }
            : undefined
        }
      >
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <capsuleGeometry args={[1.45, 5.4, 12, 20]} />
          <meshStandardMaterial color="#1D4ED8" roughness={0.42} />
        </mesh>
        <mesh position={[0, -0.35, 0.3]} rotation={[Math.PI / 2, 0, 0]}>
          <capsuleGeometry args={[1.18, 4.6, 10, 16]} />
          <meshStandardMaterial color="#BAE6FD" roughness={0.48} />
        </mesh>
        {/* Đôi vây ngực sải rộng */}
        {[-1.9, 1.9].map((fx) => (
          <mesh
            key={fx}
            position={[fx, -0.25, 0.8]}
            rotation={[0, 0, fx < 0 ? 0.35 : -0.35]}
          >
            <boxGeometry args={[2.2, 0.14, 0.85]} />
            <meshStandardMaterial color="#2563EB" roughness={0.4} />
          </mesh>
        ))}
        {/* Đuôi Cá Voi vẫy nhịp nhàng */}
        <group ref={whaleTailRef} position={[0, 0, -4.1]}>
          <mesh>
            <boxGeometry args={[3.4, 0.16, 1.1]} />
            <meshStandardMaterial color="#1E40AF" roughness={0.4} />
          </mesh>
        </group>
        {isUnderwaterView && (
          <SpritePillLabel
            position={[0, 2.5, 0]}
            text="🐋 Cá Voi Xanh 9m"
            subtext={
              scannedMegafaunaIds.includes(whaleMeta.id)
                ? "✓ Đã lưu Sổ Đại Dương"
                : "[E] Chụp ảnh Sinh vật!"
            }
            borderHex="#60A5FA"
            scaleX={2.9}
            scaleY={0.78}
          />
        )}
      </group>

      {/* 🐟 3 Cá Đuối Manta Khổng Lồ */}
      {[0, 1, 2].map((idx) => (
        <group
          key={`manta-${idx}`}
          ref={(el) => {
            mantaRefs.current[idx] = el;
          }}
          onClick={
            isUnderwaterView && onScanMegafauna
              ? (e) => {
                  e.stopPropagation();
                  onScanMegafauna(mantaMeta);
                }
              : undefined
          }
        >
          <mesh scale={[2.4, 0.18, 1.45]} rotation={[0, Math.PI / 4, 0]}>
            <boxGeometry args={[1.6, 1, 1.6]} />
            <meshStandardMaterial color="#0EA5E9" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, -1.6]}>
            <cylinderGeometry args={[0.04, 0.08, 1.8, 6]} />
            <meshStandardMaterial color="#0369A1" />
          </mesh>
          {idx === 0 && isUnderwaterView && (
            <SpritePillLabel
              position={[0, 1.4, 0]}
              text="🐟 Cá Đuối Manta"
              subtext={
                scannedMegafaunaIds.includes(mantaMeta.id)
                  ? "✓ Đã lưu Sổ Đại Dương"
                  : "[E] Chụp ảnh Sinh vật!"
              }
              borderHex="#38BDF8"
              scaleX={2.6}
              scaleY={0.72}
            />
          )}
        </group>
      ))}

      {/* 🐢 Rùa Biển Xanh Trăm Tuổi */}
      <group
        ref={turtleRef}
        position={[-8, -6.4, 92]}
        onClick={
          isUnderwaterView && onScanMegafauna
            ? (e) => {
                e.stopPropagation();
                onScanMegafauna(turtleMeta);
              }
            : undefined
        }
      >
        <mesh scale={[1.15, 0.55, 1.35]}>
          <sphereGeometry args={[0.95, 14, 12]} />
          <meshStandardMaterial color="#15803D" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.1, 1.35]}>
          <sphereGeometry args={[0.35, 10, 10]} />
          <meshStandardMaterial color="#4ADE80" roughness={0.5} />
        </mesh>
        {isUnderwaterView && (
          <SpritePillLabel
            position={[0, 1.45, 0]}
            text="🐢 Rùa Biển Trăm Tuổi"
            subtext={
              scannedMegafaunaIds.includes(turtleMeta.id)
                ? "✓ Đã lưu Sổ Đại Dương"
                : "[E] Chụp ảnh Sinh vật!"
            }
            borderHex="#4ADE80"
            scaleX={2.6}
            scaleY={0.72}
          />
        )}
      </group>

      {/* 🐬 Cá Heo Sonar */}
      <group
        ref={dolphinRef}
        position={[90, -5.3, 78]}
        onClick={
          isUnderwaterView && onScanMegafauna
            ? (e) => {
                e.stopPropagation();
                onScanMegafauna(dolphinMeta);
              }
            : undefined
        }
      >
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <capsuleGeometry args={[0.45, 1.6, 10, 14]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.55, -0.1]}>
          <coneGeometry args={[0.24, 0.55, 4]} />
          <meshStandardMaterial color="#0284C7" roughness={0.3} />
        </mesh>
        {isUnderwaterView && (
          <SpritePillLabel
            position={[0, 1.45, 0]}
            text="🐬 Cá Heo Siêu Âm"
            subtext={
              scannedMegafaunaIds.includes(dolphinMeta.id)
                ? "✓ Đã lưu Sổ Đại Dương"
                : "[E] Chụp ảnh Sinh vật!"
            }
            borderHex="#38BDF8"
            scaleX={2.6}
            scaleY={0.72}
          />
        )}
      </group>

      {/* 🐙 Bạch Tuộc Khổng Lồ 9 Não Bên Xác Tàu Đắm */}
      <group
        ref={octopusRef}
        position={[-92, -7.3, 84]}
        onClick={
          isUnderwaterView && onScanMegafauna
            ? (e) => {
                e.stopPropagation();
                onScanMegafauna(octopusMeta);
              }
            : undefined
        }
      >
        <mesh position={[0, 0.85, 0]}>
          <sphereGeometry args={[1.25, 16, 14]} />
          <meshStandardMaterial
            color="#E11D48"
            emissive="#BE123C"
            emissiveIntensity={0.35}
            roughness={0.4}
          />
        </mesh>
        {Array.from({ length: 8 }, (_, ti) => {
          const a = (ti / 8) * Math.PI * 2;
          return (
            <mesh
              key={ti}
              position={[Math.cos(a) * 1.45, 0.15, Math.sin(a) * 1.45]}
              rotation={[Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]}
            >
              <capsuleGeometry args={[0.2, 1.3, 6, 8]} />
              <meshStandardMaterial color="#FB7185" roughness={0.45} />
            </mesh>
          );
        })}
        {isUnderwaterView && (
          <SpritePillLabel
            position={[0, 2.75, 0]}
            text="🐙 Bạch Tuộc 9 Não"
            subtext={
              scannedMegafaunaIds.includes(octopusMeta.id)
                ? "✓ Đã lưu Sổ Đại Dương"
                : "[E] Chụp ảnh Sinh vật!"
            }
            borderHex="#FB7185"
            scaleX={2.6}
            scaleY={0.72}
          />
        )}
      </group>

      {/* 🪼 Rừng 10 Sứa Pha Lê Phát Sáng Vịnh Đông (x = 114, z = -18) */}
      {Array.from({ length: 10 }, (_, idx) => {
        const ang = (idx / 10) * Math.PI * 2;
        const rad = idx === 0 ? 0 : 4.2 + (idx % 3) * 3.1;
        const jx = 114 + Math.cos(ang) * rad;
        const jz = -18 + Math.sin(ang) * rad;
        const jCol =
          idx % 3 === 0 ? "#EC4899" : idx % 3 === 1 ? "#22D3EE" : "#A855F7";
        return (
          <group
            key={`jelly-${idx}`}
            ref={(el) => {
              jellyRefs.current[idx] = el;
            }}
            position={[jx, -6.0, jz]}
            onClick={
              isUnderwaterView && onScanMegafauna
                ? (e) => {
                    e.stopPropagation();
                    onScanMegafauna(jellyMeta);
                  }
                : undefined
            }
          >
            <mesh>
              <sphereGeometry
                args={[
                  idx === 0 ? 1.25 : 0.72,
                  16,
                  12,
                  0,
                  Math.PI * 2,
                  0,
                  Math.PI * 0.55,
                ]}
              />
              <meshStandardMaterial
                color={jCol}
                emissive={jCol}
                emissiveIntensity={1.25}
                transparent
                opacity={0.75}
              />
            </mesh>
            {[-0.25, 0, 0.25].map((tx, ti) => (
              <mesh key={ti} position={[tx, -0.75, 0]}>
                <cylinderGeometry args={[0.03, 0.015, 1.4, 6]} />
                <meshBasicMaterial color={jCol} transparent opacity={0.7} />
              </mesh>
            ))}
            {idx === 0 && isUnderwaterView && (
              <SpritePillLabel
                position={[0, 1.95, 0]}
                text="🪼 Sứa Hoàng Đế Pha Lê"
                subtext={
                  scannedMegafaunaIds.includes(jellyMeta.id)
                    ? "✓ Đã lưu Sổ Đại Dương"
                    : "[E] Chụp ảnh Sinh vật!"
                }
                borderHex="#EC4899"
                scaleX={2.8}
                scaleY={0.74}
              />
            )}
          </group>
        );
      })}

      {/* 8. TÁM CỔ VẬT & NGỌC TRAI TRI THỨC ĐÁY ĐẠI DƯƠNG */}
      {UNDERWATER_RELICS.map((relic, idx) => {
        const collected = collectedRelicIds.includes(relic.id);
        return (
          <group
            key={relic.id}
            position={[relic.x, 0, relic.z]}
            onClick={
              isUnderwaterView && onCollectRelic
                ? (e) => {
                    e.stopPropagation();
                    onCollectRelic(relic);
                  }
                : undefined
            }
          >
            <group
              ref={(el) => {
                relicRefs.current[idx] = el;
              }}
              position={[0, OCEAN_SEABED_Y + 1.15, 0]}
            >
              <mesh>
                <octahedronGeometry args={[0.62, 0]} />
                <meshStandardMaterial
                  color={collected ? "#64748B" : relic.accentHex}
                  emissive={relic.accentHex}
                  emissiveIntensity={collected ? 0.2 : 1.45}
                  metalness={0.35}
                  roughness={0.18}
                />
              </mesh>
            </group>
            {isUnderwaterView && (
              <SpritePillLabel
                position={[0, OCEAN_SEABED_Y + 2.45, 0]}
                text={`${relic.emoji} ${relic.name}`}
                subtext={
                  collected
                    ? "✓ Đã lưu Nhật ký Đáy Biển"
                    : `[E] Thu thập (+${relic.rewardCoins} Xu)`
                }
                borderHex={relic.accentHex}
                scaleX={3.1}
                scaleY={0.78}
              />
            )}
          </group>
        );
      })}
    </group>
  );
});
