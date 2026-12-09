"use client";

import { useFrame } from "@react-three/fiber";
import { memo, type MutableRefObject, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import type { ArcadeMachineId } from "@/lib/classroom3d/arcade-machines";
import type { CityFleetCraftId } from "@/lib/classroom3d/city-fleet";
import type { GrabbablePropEntity } from "@/lib/classroom3d/city-grabbables";
import {
  CITY_BUS_STOPS,
  CITY_DOORS,
  CITY_KNOWLEDGE_CRYSTALS,
  CITY_NPC_PEDESTRIANS,
  computeNpcTransformAtTime,
  getIntersectionTrafficState,
  type CityDoorDef,
  type CityDoorId,
  type CityShuttleState,
} from "@/lib/classroom3d/city-life";
import {
  CITY_LANDMARKS,
  CITY_POOL_WATER_BOUNDS,
  CITY_SOCCER_357_BOUNDS,
  type ClassroomLayout,
} from "@/lib/classroom3d/layout";
import type {
  CityVenueHubId,
  ExpoBoothSlot,
  MapThemeId,
  SoccerBallState,
  TimeOfDay,
  WhiteboardStroke,
} from "@/lib/classroom3d/types";

import { ArcadeRoom3D } from "./arcade-room-3d";
import { AvatarCharacterMesh } from "./avatar-3d";
import { CityCoastline3D } from "./city-coastline-3d";
import { CityGrabbablesLayer3D } from "./city-grabbables-3d";
import { CityOuterDistricts3D } from "./city-outer-districts-3d";
import {
  JapaneseVendingMachine3D,
  LiveWallClock3D,
  TrophyBookshelf3D,
  VinylJukebox3D,
} from "./classroom-props";
import { createCausticPoolWaterMaterial } from "./glsl-shaders";
import { SpritePillLabel } from "./sprite-label-3d";
import { RealisticPalmTree3D } from "./world-panorama-3d";

export interface CodeLumaCity3DProps {
  layout: ClassroomLayout;
  mapTheme: MapThemeId;
  timeOfDay?: TimeOfDay;
  shadowsEnabled: boolean;
  oakFloorTex?: THREE.Texture | null;
  tvTexture: THREE.Texture;
  photoBoothTex: THREE.Texture;
  whiteboardStrokes: WhiteboardStroke[];
  classCode: string;
  lofiPlaying: boolean;
  soccerBall: SoccerBallState;
  arcadeChampionLabel?: string | null;
  openDoors: Partial<Record<CityDoorId, boolean>>;
  collectedCrystals: string[];
  shuttlesRef: MutableRefObject<CityShuttleState[]>;
  npcPositionsRef: MutableRefObject<{ id: string; x: number; z: number }[]>;
  selfPosRef: MutableRefObject<{ x: number; y: number; z: number }>;
  grabbableProps: GrabbablePropEntity[];
  grabbablesRef: MutableRefObject<GrabbablePropEntity[]>;
  draggingPropIdRef: MutableRefObject<string | null>;
  renderInstancedDesks: (desks: ClassroomLayout["desks"]) => React.ReactNode;
  renderExpoBooth: (booth: ExpoBoothSlot) => React.ReactNode;
  renderWhiteboardAt: (x: number, y: number, z: number) => React.ReactNode;
  onFloorClick: (pt: THREE.Vector3) => void;
  onVendingDrink: () => void;
  onBookshelfTip: () => void;
  onToggleJukebox: () => void;
  onTakeBoba: () => void;
  onLibraryKiosk: () => void;
  onAiCore: () => void;
  onCoffeeBar: () => void;
  onPopcornStand: () => void;
  onKoiPond: () => void;
  onSelectArcadeMachine: (machineId: ArcadeMachineId) => void;
  onOpenHallOfFame: () => void;
  onFountainWish: () => void;
  onIceCreamCart: () => void;
  onPoolBar: () => void;
  onOpenSoccerBoard: () => void;
  onToggleDoor: (doorId: CityDoorId) => void;
  onTalkNpc: (npcId: string) => void;
  onTakeBusStop: (stopId: string) => void;
  onBoardShuttle: (shuttleId: string) => void;
  onGrabProp: (propId: string) => void;
  onFinishMouseDragProp: (propId: string, x: number, y: number, z: number) => void;
  onOpenVenueHub?: (venueId: CityVenueHubId) => void;
  onBoardCraft?: (craftId: CityFleetCraftId) => void;
}

/**
 * Vách kính kiến trúc Cutaway trong trẻo (chân tường gạch/đá + đố cửa + kính trong suốt depthWrite=false)
 * giúp tòa nhà ra dáng kiến trúc thực tế nhưng góc nhìn Isometric vẫn nhìn rõ 100% nội thất bên trong, 0 chớp nháy!
 */
function ArchitecturalGlassWall({
  x,
  z,
  length,
  axis,
  height = 3.15,
  baseColor = "#E6D5BF",
  trimColor = "#B68F66",
  glassColor = "#BAE6FD",
}: {
  x: number;
  z: number;
  length: number;
  axis: "x" | "z";
  height?: number;
  baseColor?: string;
  trimColor?: string;
  glassColor?: string;
}) {
  const rotY = axis === "x" ? 0 : Math.PI / 2;
  const mullionCount = Math.max(2, Math.round(length / 4.6) + 1);
  const glassH = Math.max(1.2, height - 1.02);

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* Phào đá chân tường (Granite Skirting Baseboard) chống thấm thực tế */}
      <mesh position={[0, 0.09, 0]}>
        <boxGeometry args={[length + 0.04, 0.18, 0.34]} />
        <meshStandardMaterial color="#94A3B8" roughness={0.62} />
      </mesh>
      {/* Chân tường gạch/đá thấp 0.76m + Nẹp bậu cửa sổ gỗ sồi */}
      <mesh position={[0, 0.44, 0]}>
        <boxGeometry args={[length, 0.62, 0.28]} />
        <meshStandardMaterial color={baseColor} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.78, 0]}>
        <boxGeometry args={[length + 0.06, 0.08, 0.34]} />
        <meshStandardMaterial color={trimColor} roughness={0.48} />
      </mesh>
      {/* Thanh đố ngang ô thoáng kính phía trên (Window Transom Bar) */}
      <mesh position={[0, height - 0.68, 0]}>
        <boxGeometry args={[length - 0.1, 0.07, 0.24]} />
        <meshStandardMaterial color={trimColor} roughness={0.5} />
      </mesh>
      {/* Dầm viền mái đua kiến trúc phía trên */}
      <mesh position={[0, height - 0.12, 0]}>
        <boxGeometry args={[length + 0.14, 0.32, 0.42]} />
        <meshStandardMaterial color={trimColor} roughness={0.52} />
      </mesh>
      {/* Các cột đố kính chia ô mặt tiền */}
      {Array.from({ length: mullionCount }, (_, idx) => {
        const ratio = mullionCount <= 1 ? 0.5 : idx / (mullionCount - 1);
        const mx = -length / 2 + ratio * length;
        return (
          <mesh key={idx} position={[mx, height / 2, 0]}>
            <boxGeometry args={[0.18, height, 0.3]} />
            <meshStandardMaterial color={trimColor} roughness={0.5} />
          </mesh>
        );
      })}
      {/* Kính kiến trúc trong suốt (depthWrite=false chống z-fighting tuyệt đối!) */}
      <mesh position={[0, 0.78 + glassH / 2, 0]}>
        <boxGeometry args={[Math.max(0.2, length - 0.18), glassH, 0.06]} />
        <meshStandardMaterial
          color={glassColor}
          transparent
          opacity={0.2}
          depthWrite={false}
          roughness={0.12}
          metalness={0.12}
        />
      </mesh>
    </group>
  );
}

/** 🚪 Cánh cửa 3D tương tác (Bản lề mở 92° hoặc Cửa trượt tự động Cyber) có va chạm đóng/mở thật! */
function InteractiveCityDoor3D({
  door,
  isOpen,
  onToggle,
}: {
  door: CityDoorDef;
  isOpen: boolean;
  onToggle: (doorId: CityDoorId) => void;
}) {
  const leftPivotRef = useRef<THREE.Group>(null);
  const rightPivotRef = useRef<THREE.Group>(null);
  const progressRef = useRef(isOpen ? 1 : 0);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const target = isOpen ? 1 : 0;
    progressRef.current += (target - progressRef.current) * Math.min(1, dt * 7.2);
    const p = progressRef.current;

    if (door.style === "sliding_cyber") {
      const slideDist = p * (door.width * 0.44);
      if (leftPivotRef.current) leftPivotRef.current.position.x = -slideDist;
      if (rightPivotRef.current) rightPivotRef.current.position.x = slideDist;
    } else {
      const swingAngle = p * 1.58; // ~90.5 độ bản lề
      if (leftPivotRef.current) leftPivotRef.current.rotation.y = -swingAngle;
      if (rightPivotRef.current) rightPivotRef.current.rotation.y = swingAngle;
    }
  });

  const rotY = door.axis === "x" ? 0 : Math.PI / 2;
  const halfW = door.width / 2;
  const leafW = halfW - 0.08;
  const leafH = door.height - 0.22;
  const isWood = door.style === "resort_wood";
  const isStadium = door.style === "stadium_gate";
  const frameCol = isWood ? "#8B5E3C" : isStadium ? "#1E293B" : "#334155";

  return (
    <group
      position={[door.x, 0, door.z]}
      rotation={[0, rotY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onToggle(door.id);
      }}
    >
      {/* Khung bao 2 trụ cửa & Đà ngang + Đèn trạng thái Mở/Đóng */}
      {[-halfW, halfW].map((jx, idx) => (
        <mesh key={idx} position={[jx, door.height / 2, 0]}>
          <boxGeometry args={[0.18, door.height, 0.3]} />
          <meshStandardMaterial color={frameCol} roughness={0.48} />
        </mesh>
      ))}
      <mesh position={[0, door.height + 0.06, 0]}>
        <boxGeometry args={[door.width + 0.34, 0.24, 0.36]} />
        <meshStandardMaterial color={frameCol} roughness={0.45} />
      </mesh>
      <mesh position={[0, door.height + 0.06, 0.19]}>
        <boxGeometry args={[door.width * 0.72, 0.07, 0.03]} />
        <meshBasicMaterial color={isOpen ? "#22C55E" : door.accentHex} />
      </mesh>

      {door.style === "sliding_cyber" ? (
        <>
          {/* Cửa kính trượt tự động 2 cánh sang 2 bên */}
          <group ref={leftPivotRef}>
            <mesh position={[-leafW / 2 - 0.01, leafH / 2 + 0.04, 0]}>
              <boxGeometry args={[leafW, leafH, 0.07]} />
              <meshStandardMaterial
                color={door.accentHex}
                transparent
                opacity={0.34}
                depthWrite={false}
                roughness={0.15}
              />
            </mesh>
            <mesh position={[-0.08, leafH / 2 + 0.04, 0]}>
              <boxGeometry args={[0.06, leafH, 0.09]} />
              <meshStandardMaterial
                color={door.accentHex}
                emissive={door.accentHex}
                emissiveIntensity={0.45}
              />
            </mesh>
          </group>
          <group ref={rightPivotRef}>
            <mesh position={[leafW / 2 + 0.01, leafH / 2 + 0.04, 0]}>
              <boxGeometry args={[leafW, leafH, 0.07]} />
              <meshStandardMaterial
                color={door.accentHex}
                transparent
                opacity={0.34}
                depthWrite={false}
                roughness={0.15}
              />
            </mesh>
            <mesh position={[0.08, leafH / 2 + 0.04, 0]}>
              <boxGeometry args={[0.06, leafH, 0.09]} />
              <meshStandardMaterial
                color={door.accentHex}
                emissive={door.accentHex}
                emissiveIntensity={0.45}
              />
            </mesh>
          </group>
        </>
      ) : (
        <>
          {/* Cánh trái gắn bản lề tại -halfW + 0.08 */}
          <group ref={leftPivotRef} position={[-halfW + 0.08, 0, 0]}>
            <mesh position={[leafW / 2, leafH / 2 + 0.04, 0]}>
              <boxGeometry args={[leafW, leafH, 0.08]} />
              {isWood ? (
                <meshStandardMaterial color="#B07D52" roughness={0.62} />
              ) : isStadium ? (
                <meshStandardMaterial
                  color="#22C55E"
                  transparent
                  opacity={0.36}
                  depthWrite={false}
                  roughness={0.35}
                />
              ) : (
                <meshStandardMaterial
                  color="#E0F2FE"
                  transparent
                  opacity={0.32}
                  depthWrite={false}
                  roughness={0.14}
                />
              )}
            </mesh>
            {/* Khung nẹp & Tay nắm cửa mạ đồng */}
            <mesh position={[leafW - 0.14, 1.15, 0.07]}>
              <boxGeometry args={[0.05, 0.42, 0.08]} />
              <meshStandardMaterial color="#FBBF24" metalness={0.5} roughness={0.3} />
            </mesh>
          </group>

          {/* Cánh phải gắn bản lề tại +halfW - 0.08 */}
          <group ref={rightPivotRef} position={[halfW - 0.08, 0, 0]}>
            <mesh position={[-leafW / 2, leafH / 2 + 0.04, 0]}>
              <boxGeometry args={[leafW, leafH, 0.08]} />
              {isWood ? (
                <meshStandardMaterial color="#B07D52" roughness={0.62} />
              ) : isStadium ? (
                <meshStandardMaterial
                  color="#22C55E"
                  transparent
                  opacity={0.36}
                  depthWrite={false}
                  roughness={0.35}
                />
              ) : (
                <meshStandardMaterial
                  color="#E0F2FE"
                  transparent
                  opacity={0.32}
                  depthWrite={false}
                  roughness={0.14}
                />
              )}
            </mesh>
            <mesh position={[-leafW + 0.14, 1.15, 0.07]}>
              <boxGeometry args={[0.05, 0.42, 0.08]} />
              <meshStandardMaterial color="#FBBF24" metalness={0.5} roughness={0.3} />
            </mesh>
          </group>
        </>
      )}

      <SpritePillLabel
        position={[0, door.height + 0.62, 0]}
        text={isOpen ? `🔓 ${door.label}` : `🚪 ${door.label}`}
        subtext={isOpen ? "[E / Click] Đóng cửa" : "[E / Click] Mở cửa bước vào"}
        borderHex={isOpen ? "#22C55E" : door.accentHex}
        scaleX={2.65}
        scaleY={0.58}
      />
    </group>
  );
}

/**
 * 🚦 Hệ thống Đèn giao thông 16s thật + 2 Xe Điện Tự Hành Campus tự động phanh dừng trước vạch Zebra khi đèn Đỏ!
 */
function CityTrafficAndShuttles3D({
  shadowsEnabled,
  shuttlesRef,
  onBoardShuttle,
}: {
  shadowsEnabled: boolean;
  shuttlesRef: MutableRefObject<CityShuttleState[]>;
  onBoardShuttle: (shuttleId: string) => void;
}) {
  const ewBulbRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const nsBulbRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const shuttleEastRef = useRef<THREE.Group>(null);
  const shuttleWestRef = useRef<THREE.Group>(null);
  const brakeEastRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const brakeWestRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const signal = getIntersectionTrafficState(t);

    // Cập nhật độ sáng đèn Đỏ (0) - Vàng (1) - Xanh (2) cho 2 trục đường
    const applySignal = (
      mats: (THREE.MeshBasicMaterial | null)[],
      state: "red" | "yellow" | "green"
    ) => {
      for (let pole = 0; pole < 2; pole++) {
        const rMat = mats[pole * 3 + 0];
        const yMat = mats[pole * 3 + 1];
        const gMat = mats[pole * 3 + 2];
        if (rMat) rMat.color.set(state === "red" ? "#EF4444" : "#3B181E");
        if (yMat) yMat.color.set(state === "yellow" ? "#FACC15" : "#3F3516");
        if (gMat) gMat.color.set(state === "green" ? "#22C55E" : "#143524");
      }
    };
    applySignal(ewBulbRefs.current, signal.eastWest);
    applySignal(nsBulbRefs.current, signal.northSouth);

    const [s0, s1] = shuttlesRef.current;
    if (s0 && shuttleEastRef.current) {
      shuttleEastRef.current.position.set(s0.x, 0.04, s0.z);
      brakeEastRefs.current.forEach((m) =>
        m?.color.set(s0.isBraking ? "#FF1744" : "#7F1D1D")
      );
    }
    if (s1 && shuttleWestRef.current) {
      shuttleWestRef.current.position.set(s1.x, 0.04, s1.z);
      brakeWestRefs.current.forEach((m) =>
        m?.color.set(s1.isBraking ? "#FF1744" : "#7F1D1D")
      );
    }
  });

  const renderShuttleBody = (
    shuttleId: string,
    accentHex: string,
    routeText: string,
    brakeRefs: MutableRefObject<(THREE.MeshBasicMaterial | null)[]>
  ) => (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onBoardShuttle(shuttleId);
      }}
    >
      {/* Thân xe điện bo gọn hiện đại có va chạm thật */}
      <mesh position={[0, 0.72, 0]} castShadow={shadowsEnabled}>
        <boxGeometry args={[3.5, 1.08, 1.56]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.32} metalness={0.12} />
      </mesh>
      <mesh position={[0, 0.36, 0]}>
        <boxGeometry args={[3.56, 0.24, 1.6]} />
        <meshStandardMaterial color={accentHex} roughness={0.38} />
      </mesh>
      {/* Khoang kính Panorama xanh dịu */}
      <mesh position={[0.05, 1.02, 0]}>
        <boxGeometry args={[2.85, 0.56, 1.48]} />
        <meshStandardMaterial color="#38BDF8" roughness={0.18} metalness={0.25} />
      </mesh>
      {/* Mui xe trắng */}
      <mesh position={[0, 1.32, 0]}>
        <boxGeometry args={[2.95, 0.1, 1.46]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
      </mesh>
      {/* Đèn pha trước & đèn phanh hậu sáng đỏ khi nhường người đi bộ / dừng đèn đỏ */}
      {[-0.55, 0.55].map((wz, wi) => (
        <group key={wi}>
          <mesh position={[1.77, 0.52, wz]}>
            <boxGeometry args={[0.05, 0.14, 0.24]} />
            <meshBasicMaterial color="#FEF08A" />
          </mesh>
          <mesh position={[-1.77, 0.52, wz]}>
            <boxGeometry args={[0.06, 0.16, 0.28]} />
            <meshBasicMaterial
              ref={(el) => {
                brakeRefs.current[wi] = el;
              }}
              color="#EF4444"
            />
          </mesh>
        </group>
      ))}
      {/* 4 Bánh xe */}
      {[
        [-1.08, -0.78],
        [1.08, -0.78],
        [-1.08, 0.78],
        [1.08, 0.78],
      ].map(([wx, wz], idx) => (
        <mesh key={idx} position={[wx, 0.26, wz]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.26, 0.26, 0.18, 12]} />
          <meshStandardMaterial color="#1E293B" roughness={0.65} />
        </mesh>
      ))}
      <SpritePillLabel
        position={[0, 1.92, 0]}
        text={routeText}
        subtext="Tự nhường người đi bộ · [E] Lên xe"
        borderHex={accentHex}
        scaleX={2.85}
        scaleY={0.52}
      />
    </group>
  );

  return (
    <group>
      {/* 2 Cột đèn điều tiết trục Đông-Tây */}
      {[
        [-5.5, 5.5, Math.PI / 2],
        [5.5, -5.5, -Math.PI / 2],
      ].map(([tx, tz, rot], poleIdx) => (
        <group key={`tl-ew-${poleIdx}`} position={[tx, 0, tz]} rotation={[0, rot, 0]}>
          <mesh position={[0, 1.7, 0]}>
            <cylinderGeometry args={[0.07, 0.09, 3.4, 8]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[0, 3.35, 0]}>
            <boxGeometry args={[0.32, 0.88, 0.28]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          {[3.62, 3.35, 3.08].map((ly, li) => (
            <mesh key={li} position={[0, ly, 0.15]}>
              <sphereGeometry args={[0.09, 10, 10]} />
              <meshBasicMaterial
                ref={(el) => {
                  ewBulbRefs.current[poleIdx * 3 + li] = el;
                }}
                color="#22C55E"
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* 2 Cột đèn điều tiết trục Bắc-Nam */}
      {[
        [-5.5, -5.5, 0],
        [5.5, 5.5, Math.PI],
      ].map(([tx, tz, rot], poleIdx) => (
        <group key={`tl-ns-${poleIdx}`} position={[tx, 0, tz]} rotation={[0, rot, 0]}>
          <mesh position={[0, 1.7, 0]}>
            <cylinderGeometry args={[0.07, 0.09, 3.4, 8]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[0, 3.35, 0]}>
            <boxGeometry args={[0.32, 0.88, 0.28]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          {[3.62, 3.35, 3.08].map((ly, li) => (
            <mesh key={li} position={[0, ly, 0.15]}>
              <sphereGeometry args={[0.09, 10, 10]} />
              <meshBasicMaterial
                ref={(el) => {
                  nsBulbRefs.current[poleIdx * 3 + li] = el;
                }}
                color="#EF4444"
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* 2 Xe Điện Tự Hành Campus */}
      <group ref={shuttleEastRef} position={[-36, 0.04, 2.15]}>
        {renderShuttleBody(
          "shuttle-beach",
          "#10B981",
          "🚌 Xe Điện Tuyến Biển",
          brakeEastRefs
        )}
      </group>
      <group
        ref={shuttleWestRef}
        position={[36, 0.04, -2.15]}
        rotation={[0, Math.PI, 0]}
      >
        {renderShuttleBody(
          "shuttle-academy",
          "#0EA5E9",
          "🚌 Xe Điện Tuyến Học Viện",
          brakeWestRefs
        )}
      </group>
    </group>
  );
}

/** 🚶‍♂️ Hệ thống 10 Người Đi Bộ NPC 3D dạo phố (biết dừng lại nhường/chào khi người chơi đứng trước mặt!) */
function CityPedestrians3D({
  npcPositionsRef,
  selfPosRef,
  onTalkNpc,
}: {
  npcPositionsRef: MutableRefObject<{ id: string; x: number; z: number }[]>;
  selfPosRef: MutableRefObject<{ x: number; y: number; z: number }>;
  onTalkNpc: (npcId: string) => void;
}) {
  const npcRefs = useRef<(THREE.Group | null)[]>([]);
  const npcTimesRef = useRef<number[]>(CITY_NPC_PEDESTRIANS.map(() => 0));

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const selfPos = selfPosRef.current;
    const liveList: { id: string; x: number; z: number }[] = [];

    CITY_NPC_PEDESTRIANS.forEach((npc, idx) => {
      const grp = npcRefs.current[idx];
      const curTr = computeNpcTransformAtTime(npc, npcTimesRef.current[idx]);
      const distToSelf = Math.hypot(selfPos.x - curTr.x, selfPos.z - curTr.z);
      const isPlayerRightInFront = selfPos.y < 1.3 && distToSelf < 1.48;

      if (!isPlayerRightInFront) {
        npcTimesRef.current[idx] += dt;
      }

      const tr = computeNpcTransformAtTime(npc, npcTimesRef.current[idx]);
      liveList.push({ id: npc.id, x: tr.x, z: tr.z });

      if (!grp) return;
      grp.position.set(tr.x, 0.04, tr.z);
      grp.rotation.y = isPlayerRightInFront
        ? Math.atan2(selfPos.x - tr.x, selfPos.z - tr.z)
        : tr.yaw;
    });

    npcPositionsRef.current = liveList;
  });

  return (
    <group>
      {CITY_NPC_PEDESTRIANS.map((npc, idx) => {
        const hasQuiz = Boolean(npc.quizzes && npc.quizzes.length > 0);
        return (
          <group
            key={npc.id}
            ref={(el) => {
              npcRefs.current[idx] = el;
            }}
            position={[npc.waypoints[0].x, 0.04, npc.waypoints[0].z]}
            onClick={(e) => {
              e.stopPropagation();
              onTalkNpc(npc.id);
            }}
          >
            <AvatarCharacterMesh
              avatar={npc.avatar}
              isMoving
              isRunning={false}
              isJumping={false}
              isSeated={false}
              emote={null}
              role={npc.id === "npc-mentor-minh" ? "teacher" : "student"}
            />
            <SpritePillLabel
              position={[0, 2.05, 0]}
              text={hasQuiz ? `💬 ${npc.name}` : `👋 ${npc.name}`}
              subtext={
                hasQuiz
                  ? `${npc.roleBadge} · [E] Đố vui +20 Xu`
                  : npc.ambientQuotes[0] ?? npc.roleBadge
              }
              borderHex={hasQuiz ? "#F59E0B" : "#38BDF8"}
              scaleX={hasQuiz ? 2.65 : 2.35}
              scaleY={0.55}
            />
          </group>
        );
      })}
    </group>
  );
}

/** 💎 5 Tinh Thể Tri Thức 3D xoay phát sáng + 3 Trạm Xe Buýt Thông Minh + Cầu Cảng Gỗ Bờ Biển! */
function CityCrystalsBusStopsAndPier3D({
  collectedCrystals,
  shadowsEnabled,
  onTakeBusStop,
  onFloorClick,
}: {
  collectedCrystals: string[];
  shadowsEnabled: boolean;
  onTakeBusStop: (stopId: string) => void;
  onFloorClick: (pt: THREE.Vector3) => void;
}) {
  const crystalRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    crystalRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      mesh.rotation.y = t * 1.65 + idx;
      mesh.position.y = 1.18 + Math.sin(t * 2.5 + idx * 1.3) * 0.16;
    });
  });

  return (
    <group>
      {/* 🌉 CẦU CẢNG GỖ VEN BIỂN (Wooden Ocean Boardwalk Pier tại x=35.0, z=38..43.6) */}
      <group position={[35.0, 0, 40.4]}>
        <mesh
          position={[0, 0.14, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <boxGeometry args={[4.2, 0.18, 6.8]} />
          <meshStandardMaterial color="#B07D52" roughness={0.68} />
        </mesh>
        {/* Vạch ván gỗ cầu cảng */}
        {[-2.4, -1.2, 0, 1.2, 2.4].map((pz, idx) => (
          <mesh key={idx} position={[0, 0.24, pz]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[4.05, 0.06]} />
            <meshBasicMaterial
              color="#7C5438"
              polygonOffset
              polygonOffsetFactor={-2}
              polygonOffsetUnits={-2}
            />
          </mesh>
        ))}
        {/* Cọc gỗ lan can 2 bên cầu cảng */}
        {[-1.95, 1.95].map((px) =>
          [-2.8, -0.9, 1.0, 2.9].map((pz, idx) => (
            <mesh key={`${px}-${idx}`} position={[px, 0.55, pz]} castShadow={shadowsEnabled}>
              <cylinderGeometry args={[0.1, 0.11, 0.95, 8]} />
              <meshStandardMaterial color="#7C5438" roughness={0.7} />
            </mesh>
          ))
        )}
      </group>

      {/* 🚏 3 TRẠM XE BUÝT ĐÔ THỊ THÔNG MINH ([E] Bắt chuyến đi nhanh qua các khu phố) */}
      {CITY_BUS_STOPS.map((stop) => {
        const rotY = stop.z < 0 ? 0 : Math.PI;
        return (
          <group
            key={stop.id}
            position={[stop.x, 0, stop.z]}
            rotation={[0, rotY, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onTakeBusStop(stop.id);
            }}
          >
            {/* Mái kính nhà chờ xe buýt */}
            {[-1.35, 1.35].map((sx) => (
              <mesh key={sx} position={[sx, 1.35, -0.35]}>
                <cylinderGeometry args={[0.06, 0.07, 2.7, 8]} />
                <meshStandardMaterial color="#1E293B" />
              </mesh>
            ))}
            <mesh position={[0, 2.72, -0.05]}>
              <boxGeometry args={[3.1, 0.12, 1.35]} />
              <meshStandardMaterial color="#0EA5E9" roughness={0.35} />
            </mesh>
            {/* Vách kính chắn gió phía sau */}
            <mesh position={[0, 1.4, -0.38]}>
              <boxGeometry args={[2.6, 2.1, 0.06]} />
              <meshStandardMaterial
                color="#BAE6FD"
                transparent
                opacity={0.24}
                depthWrite={false}
              />
            </mesh>
            {/* Ghế gỗ ngồi đợi xe */}
            <mesh position={[0, 0.44, -0.15]}>
              <boxGeometry args={[2.1, 0.1, 0.46]} />
              <meshStandardMaterial color="#D4A373" roughness={0.6} />
            </mesh>
            <SpritePillLabel
              position={[0, 3.3, 0]}
              text={`🚏 ${stop.name}`}
              subtext="[E / Click] Lên tuyến Xe buýt nhanh"
              borderHex="#38BDF8"
              scaleX={2.8}
              scaleY={0.56}
            />
          </group>
        );
      })}

      {/* 💎 5 TINH THỂ TRI THỨC 3D (Chạy lại gần tự động thu thập nhận +25 XP & +15 Xu!) */}
      {CITY_KNOWLEDGE_CRYSTALS.map((crystal, idx) => {
        if (collectedCrystals.includes(crystal.id)) return null;
        return (
          <group key={crystal.id} position={[crystal.x, 0, crystal.z]}>
            <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.45, 0.65, 24]} />
              <meshBasicMaterial
                color={crystal.colorHex}
                side={THREE.DoubleSide}
                polygonOffset
                polygonOffsetFactor={-2}
                polygonOffsetUnits={-2}
              />
            </mesh>
            <mesh
              ref={(el) => {
                crystalRefs.current[idx] = el;
              }}
              position={[0, 1.18, 0]}
            >
              <octahedronGeometry args={[0.44, 0]} />
              <meshStandardMaterial
                color={crystal.colorHex}
                emissive={crystal.colorHex}
                emissiveIntensity={0.65}
                roughness={0.18}
                metalness={0.3}
              />
            </mesh>
            <SpritePillLabel
              position={[0, 2.1, 0]}
              text={`💎 ${crystal.title}`}
              subtext="Chạm vào để thu thập (+15 Xu)"
              borderHex={crystal.colorHex}
              scaleX={2.5}
              scaleY={0.52}
            />
          </group>
        );
      })}
    </group>
  );
}

/**
 * 🏙️ THÀNH PHỐ HỌC VIỆN CODELUMA (108m × 88m) — THẾ GIỚI MỞ LIÊN HOÀN, 0 PHÒNG LẺ, 0 CHỚP NHÁY!
 * Đầy đủ kiến trúc mặt kính Cutaway, 6 Cửa đóng/mở vật lý, 10 Người đi bộ NPC đố vui lập trình,
 * Đèn giao thông 16s điều tiết 2 Xe Điện Tự Hành, 3 Trạm Xe buýt, Cầu cảng biển & 5 Tinh thể Tri thức!
 */
export const CodeLumaCity3D = memo(function CodeLumaCity3D({
  layout,
  timeOfDay = "morning",
  shadowsEnabled,
  oakFloorTex,
  tvTexture,
  photoBoothTex,
  lofiPlaying,
  soccerBall,
  arcadeChampionLabel,
  openDoors,
  collectedCrystals,
  shuttlesRef,
  npcPositionsRef,
  selfPosRef,
  grabbableProps,
  grabbablesRef,
  draggingPropIdRef,
  renderInstancedDesks,
  renderExpoBooth,
  renderWhiteboardAt,
  onFloorClick,
  onVendingDrink,
  onBookshelfTip,
  onToggleJukebox,
  onTakeBoba,
  onLibraryKiosk,
  onAiCore,
  onCoffeeBar,
  onPopcornStand,
  onKoiPond,
  onSelectArcadeMachine,
  onOpenHallOfFame,
  onFountainWish,
  onIceCreamCart,
  onPoolBar,
  onOpenSoccerBoard,
  onToggleDoor,
  onTalkNpc,
  onTakeBusStop,
  onBoardShuttle,
  onGrabProp,
  onFinishMouseDragProp,
  onOpenVenueHub,
  onBoardCraft,
}: CodeLumaCity3DProps) {
  const fountainJetsRef = useRef<(THREE.Mesh | null)[]>([]);
  const aiCoreRingRef = useRef<THREE.Mesh>(null);
  const libGlobeRef = useRef<THREE.Mesh>(null);
  const koiRefs = useRef<(THREE.Mesh | null)[]>([]);
  const poolFloatiesRef = useRef<(THREE.Group | null)[]>([]);

  const causticWaterMat = useMemo(() => createCausticPoolWaterMaterial(), []);
  useEffect(() => () => causticWaterMat.dispose(), [causticWaterMat]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    causticWaterMat.uniforms.uTime.value = t;

    fountainJetsRef.current.forEach((m, idx) => {
      if (!m) return;
      const cycle = (t * 1.4 + idx * 0.25) % 1;
      const ang = (idx / 8) * Math.PI * 2;
      const r = cycle * 1.45;
      m.position.set(
        Math.cos(ang) * r,
        0.95 + Math.sin(cycle * Math.PI) * 1.15,
        Math.sin(ang) * r
      );
    });

    if (aiCoreRingRef.current) {
      aiCoreRingRef.current.rotation.y = t * 0.9;
      aiCoreRingRef.current.rotation.x = Math.sin(t * 0.7) * 0.35;
    }
    if (libGlobeRef.current) {
      libGlobeRef.current.rotation.y = t * 0.55;
    }

    koiRefs.current.forEach((k, idx) => {
      if (!k) return;
      const a = t * 0.75 + idx * 1.55;
      k.position.set(
        CITY_LANDMARKS.koiPond.x + Math.cos(a) * 2.1,
        0.09,
        CITY_LANDMARKS.koiPond.z + Math.sin(a * 1.3) * 1.2
      );
      k.rotation.y = -a;
    });

    poolFloatiesRef.current.forEach((fl, idx) => {
      if (!fl) return;
      fl.position.y = 0.1 + Math.sin(t * 1.8 + idx * 1.7) * 0.04;
      fl.rotation.y = Math.sin(t * 0.5 + idx) * 0.2;
    });
  });

  const cityW = layout.bounds.maxX - layout.bounds.minX;
  const cityD = layout.bounds.maxZ - layout.bounds.minZ;

  const pitchW = CITY_SOCCER_357_BOUNDS.maxX - CITY_SOCCER_357_BOUNDS.minX;
  const pitchD = CITY_SOCCER_357_BOUNDS.maxZ - CITY_SOCCER_357_BOUNDS.minZ;
  const pitchCz = (CITY_SOCCER_357_BOUNDS.minZ + CITY_SOCCER_357_BOUNDS.maxZ) / 2;
  const stripeCount = 8;
  const stripeW = pitchW / stripeCount;

  const poolW = CITY_POOL_WATER_BOUNDS.maxX - CITY_POOL_WATER_BOUNDS.minX;
  const poolD = CITY_POOL_WATER_BOUNDS.maxZ - CITY_POOL_WATER_BOUNDS.minZ;
  const poolCx = (CITY_POOL_WATER_BOUNDS.minX + CITY_POOL_WATER_BOUNDS.maxX) / 2;
  const poolCz = (CITY_POOL_WATER_BOUNDS.minZ + CITY_POOL_WATER_BOUNDS.maxZ) / 2;

  const ewDashes = [
    -78, -72, -66, -60, -54, -48, -42, -36, -30, -24, -18, -12, 12, 18, 24, 30,
    36, 42, 48, 54, 60, 66, 72, 78,
  ];
  const nsDashes = [-45, -39, -33, -27, -21, -15, -9];

  const streetLamps: [number, number][] = [
    [-38, -5.6],
    [-22, -5.6],
    [-9, -5.6],
    [9, -5.6],
    [25, -5.6],
    [41, -5.6],
    [-38, 5.6],
    [-20, 5.6],
    [26, 5.6],
    [40, 5.6],
    [-5.6, -28],
    [-5.6, -14],
    [5.6, -28],
    [5.6, -14],
  ];

  const cityTrees: [number, number, string][] = [
    [-44, -6.4, "#52B788"],
    [-13.5, -6.4, "#74C69D"],
    [14.5, -6.4, "#52B788"],
    [-48, 8.8, "#52B788"],
    [-18, 8.8, "#F9A8D4"],
    [-49, 38, "#52B788"],
    [-17, 38, "#74C69D"],
  ];

  return (
    <group>
      {/* ===================== 0. KÈ ĐÁ TRAVERTINE BỜ BIỂN, NỀN ĐẢO THÀNH PHỐ & ĐẠI LỘ NHỰA ASPHALT (0 Z-FIGHTING!) ===================== */}
      <mesh position={[0, -0.42, 0]}>
        <boxGeometry args={[cityW + 0.8, 0.82, cityD + 0.8]} />
        <meshStandardMaterial color="#DFD2BE" roughness={0.68} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow={shadowsEnabled}
        onClick={(e) => {
          e.stopPropagation();
          onFloorClick(e.point.clone());
        }}
      >
        <planeGeometry args={[cityW, cityD]} />
        <meshStandardMaterial color="#73BF78" roughness={0.88} />
      </mesh>

      {/* Vỉa hè đá kem ấm dọc 2 trục Đại lộ */}
      <mesh
        position={[0, 0.02, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onFloorClick(e.point.clone());
        }}
      >
        <planeGeometry args={[cityW - 0.4, 11.6]} />
        <meshStandardMaterial color="#E7DEC8" roughness={0.82} />
      </mesh>
      <mesh
        position={[0, 0.022, -19.5]}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onFloorClick(e.point.clone());
        }}
      >
        <planeGeometry args={[11.6, 60]} />
        <meshStandardMaterial color="#E7DEC8" roughness={0.82} />
      </mesh>

      {/* Mặt đường nhựa Asphalt xám than êm dịu */}
      <mesh
        position={[0, 0.036, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onFloorClick(e.point.clone());
        }}
      >
        <planeGeometry args={[cityW - 0.6, 8.4]} />
        <meshStandardMaterial color="#364152" roughness={0.85} />
      </mesh>
      <mesh
        position={[0, 0.038, -19.5]}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onFloorClick(e.point.clone());
        }}
      >
        <planeGeometry args={[8.4, 59.6]} />
        <meshStandardMaterial color="#364152" roughness={0.85} />
      </mesh>

      {/* Vòng Xoay Quảng Trường Trung Tâm */}
      <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[5.8, 36]} />
        <meshStandardMaterial color="#364152" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.052, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.5, 3.1, 32]} />
        <meshStandardMaterial color="#E7DEC8" roughness={0.75} />
      </mesh>

      {/* Vạch tim đường vàng đứt đoạn + Vạch Zebra trắng cho người đi bộ */}
      {ewDashes.map((dx) => (
        <mesh key={`ew-${dx}`} position={[dx, 0.052, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.4, 0.18]} />
          <meshBasicMaterial
            color="#FACC15"
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
          />
        </mesh>
      ))}
      {nsDashes.map((dz) => (
        <mesh key={`ns-${dz}`} position={[0, 0.052, dz]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.18, 2.4]} />
          <meshBasicMaterial
            color="#FACC15"
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
          />
        </mesh>
      ))}
      {[-7.5, 7.5].map((zx) =>
        [-2.8, -1.4, 0, 1.4, 2.8].map((zo, zi) => (
          <mesh
            key={`zeb-x-${zx}-${zi}`}
            position={[zx, 0.054, zo]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[1.9, 0.52]} />
            <meshBasicMaterial
              color="#F8FAFC"
              polygonOffset
              polygonOffsetFactor={-3}
              polygonOffsetUnits={-3}
            />
          </mesh>
        ))
      )}
      {[-7.5].map((zz) =>
        [-2.8, -1.4, 0, 1.4, 2.8].map((xo, xi) => (
          <mesh
            key={`zeb-z-${zz}-${xi}`}
            position={[xo, 0.054, zz]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[0.52, 1.9]} />
            <meshBasicMaterial
              color="#F8FAFC"
              polygonOffset
              polygonOffsetFactor={-3}
              polygonOffsetUnits={-3}
            />
          </mesh>
        ))
      )}

      {/* Đèn đường Đô thị ấm áp */}
      {streetLamps.map(([lx, lz], idx) => (
        <group key={`lamp-${idx}`} position={[lx, 0, lz]}>
          <mesh position={[0, 1.85, 0]}>
            <cylinderGeometry args={[0.05, 0.08, 3.7, 8]} />
            <meshStandardMaterial color="#475569" />
          </mesh>
          <mesh position={[0, 3.8, 0]}>
            <sphereGeometry args={[0.22, 10, 10]} />
            <meshStandardMaterial
              color="#FEF3C7"
              emissive="#FBBF24"
              emissiveIntensity={0.8}
            />
          </mesh>
        </group>
      ))}

      {/* ⛲ ĐÀI PHUN NƯỚC ƯỚC NGUYỆN GIỮA BÙNG BINH QUẢNG TRƯỜNG TRUNG TÂM (0, 0) */}
      <group
        position={[CITY_LANDMARKS.fountain.x, 0, CITY_LANDMARKS.fountain.z]}
        onClick={(e) => {
          e.stopPropagation();
          onFountainWish();
        }}
      >
        <mesh position={[0, 0.26, 0]} castShadow={shadowsEnabled}>
          <cylinderGeometry args={[2.0, 2.2, 0.52, 24]} />
          <meshStandardMaterial color="#F1F5F9" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.53, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.82, 24]} />
          <meshStandardMaterial color="#22D3EE" roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.85, 0]}>
          <cylinderGeometry args={[0.38, 0.52, 1.1, 16]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
        </mesh>
        {Array.from({ length: 8 }, (_, idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              fountainJetsRef.current[idx] = el;
            }}
          >
            <sphereGeometry args={[0.11, 8, 8]} />
            <meshBasicMaterial color="#BAE6FD" />
          </mesh>
        ))}
        <SpritePillLabel
          position={[0, 2.65, 0]}
          text="⛲ Quảng Trường Trung Tâm"
          subtext="[E] Tung xu · [V] Lái xe · [Q] Nhiệm vụ"
          borderHex="#38BDF8"
          scaleX={3.25}
        />
      </group>

      {/* ===================== 1. KHU TÂY-BẮC: TÒA HỌC VIỆN CODELUMA + THƯ VIỆN + LAB AI ===================== */}
      <group>
        {/* Sàn ván gỗ sồi PBR thực tế cho toàn Tòa Học Viện */}
        <mesh
          position={[-31.2, 0.03, -22.5]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow={shadowsEnabled}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[41.0, 27.5]} />
          <meshStandardMaterial
            map={oakFloorTex ?? undefined}
            color={oakFloorTex ? "#F8EFE4" : "#EAD7BE"}
            roughness={0.68}
          />
        </mesh>
        {/* Thảm sảnh chính dẫn thẳng từ Cửa Kính Tòa Học Viện tới Bục Giảng */}
        <mesh position={[-24.0, 0.045, -21.0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.35, 22.8]} />
          <meshStandardMaterial color="#F8F4EC" roughness={0.85} />
        </mesh>

        {/* Tường hậu Tòa Học viện + Hệ Mặt Tiền Kính Kiến Trúc Cutaway chừa đúng Cửa Học Viện & Cửa Lab */}
        <mesh position={[-31.2, 2.8, -36.2]}>
          <boxGeometry args={[41.2, 5.6, 0.45]} />
          <meshStandardMaterial color="#F5EFE6" roughness={0.65} />
        </mesh>
        <ArchitecturalGlassWall x={-38.6} z={-8.8} length={25.8} axis="x" />
        <ArchitecturalGlassWall x={-16.65} z={-8.8} length={11.3} axis="x" />
        <ArchitecturalGlassWall x={-51.5} z={-22.5} length={27.4} axis="z" />
        <ArchitecturalGlassWall x={-11.0} z={-22.5} length={27.4} axis="z" />
        {/* Vách kính ngăn Phòng Máy Tính & Cánh Tây Thư Viện/Lab AI chừa đúng ô cửa trượt `door-lab` */}
        <ArchitecturalGlassWall
          x={-37.8}
          z={-29.05}
          length={13.9}
          axis="z"
          height={2.95}
          glassColor="#A5F3FC"
        />
        <ArchitecturalGlassWall
          x={-37.8}
          z={-13.9}
          length={10.0}
          axis="z"
          height={2.95}
          glassColor="#A5F3FC"
        />

        {/* Mái đón sảnh Học viện & 2 Chậu cây cảnh trang trí trước cửa chính */}
        <mesh position={[-24.0, 3.24, -8.15]} castShadow={shadowsEnabled}>
          <boxGeometry args={[4.8, 0.18, 1.5]} />
          <meshStandardMaterial color="#2B8A9C" roughness={0.45} />
        </mesh>
        {[-26.3, -21.7].map((px) => (
          <group key={px} position={[px, 0, -8.1]}>
            <mesh position={[0, 0.32, 0]}>
              <cylinderGeometry args={[0.32, 0.24, 0.64, 12]} />
              <meshStandardMaterial color="#C89F74" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.88, 0]}>
              <dodecahedronGeometry args={[0.48, 1]} />
              <meshStandardMaterial color="#2A9D8F" roughness={0.7} />
            </mesh>
          </group>
        ))}

        <SpritePillLabel
          position={[-24.0, 5.1, -9.2]}
          text="🏫 TÒA HỌC VIỆN CODELUMA"
          subtext="Mở cửa kính [E] · 16 Máy tính VS Code · Thư viện · Lab AI"
          borderHex="#2B8A9C"
          scaleX={3.75}
          scaleY={0.78}
        />

        {/* Bục giảng & Bàn Thầy Giáo */}
        <mesh position={[-24.0, 0.15, -33.2]} castShadow={shadowsEnabled}>
          <boxGeometry args={[14.5, 0.3, 3.6]} />
          <meshStandardMaterial color="#D5B594" roughness={0.55} />
        </mesh>
        <group position={[CITY_LANDMARKS.teacherDesk.x, 0, CITY_LANDMARKS.teacherDesk.z]}>
          <mesh position={[0, 0.72, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[2.5, 0.82, 1.1]} />
            <meshStandardMaterial color="#C89F74" roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.15, 0]}>
            <boxGeometry args={[2.6, 0.08, 1.16]} />
            <meshStandardMaterial color="#F5EBE0" roughness={0.45} />
          </mesh>
        </group>

        {/* Smart OLED TV & Bảng Trắng Vẽ Chung & Đồng hồ */}
        <group position={[CITY_LANDMARKS.tv.x, CITY_LANDMARKS.tv.y, CITY_LANDMARKS.tv.z]}>
          <mesh castShadow={shadowsEnabled}>
            <boxGeometry args={[7.8, 4.1, 0.18]} />
            <meshStandardMaterial color="#2D3338" roughness={0.32} />
          </mesh>
          <mesh position={[0, 0, 0.11]}>
            <planeGeometry args={[7.45, 3.76]} />
            <meshBasicMaterial map={tvTexture} />
          </mesh>
        </group>

        {renderWhiteboardAt(
          CITY_LANDMARKS.whiteboard.x,
          CITY_LANDMARKS.whiteboard.y,
          CITY_LANDMARKS.whiteboard.z
        )}
        <LiveWallClock3D position={[-14.5, 4.1, -35.9]} />

        {/* Máy Jukebox Lo-Fi · Máy Bán Nước · Kệ Sách Cúp Vàng */}
        <group
          position={[
            CITY_LANDMARKS.jukebox.x + 10.8,
            0,
            CITY_LANDMARKS.jukebox.z + 3.2,
          ]}
        >
          <VinylJukebox3D playing={lofiPlaying} onToggle={onToggleJukebox} />
        </group>
        <group
          position={[
            CITY_LANDMARKS.vending.x - 11.1,
            0,
            CITY_LANDMARKS.vending.z + 3.6,
          ]}
        >
          <JapaneseVendingMachine3D onInteract={onVendingDrink} />
        </group>
        <group
          position={[
            CITY_LANDMARKS.bookshelf.x - 11.1,
            0,
            CITY_LANDMARKS.bookshelf.z - 3.4,
          ]}
        >
          <TrophyBookshelf3D onInteract={onBookshelfTip} />
        </group>

        {/* 16–20 Bàn máy tính học viên */}
        {renderInstancedDesks(layout.desks)}

        {/* 📚 CÁNH TÂY: THƯ VIỆN CODE & 🤖 PHÒNG LAB AI */}
        <group
          position={[CITY_LANDMARKS.libraryKiosk.x, 0, CITY_LANDMARKS.libraryKiosk.z]}
          onClick={(e) => {
            e.stopPropagation();
            onLibraryKiosk();
          }}
        >
          <mesh position={[0, 0.55, 0]}>
            <cylinderGeometry args={[0.72, 0.88, 1.1, 16]} />
            <meshStandardMaterial color="#6F4E37" roughness={0.55} />
          </mesh>
          <mesh ref={libGlobeRef} position={[0, 1.55, 0]}>
            <icosahedronGeometry args={[0.58, 1]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#0284C7"
              emissiveIntensity={0.45}
              wireframe
            />
          </mesh>
          <SpritePillLabel
            position={[0, 2.55, 0]}
            text="📚 Thư Viện Code"
            subtext="[E] Quả cầu Tri thức"
            borderHex="#38BDF8"
          />
        </group>
        {[
          [-48.2, -25.4],
          [-41.4, -25.4],
        ].map(([tx, tz], idx) => (
          <group key={`lib-t-${idx}`} position={[tx, 0, tz]}>
            <mesh position={[0, 0.72, 0]} castShadow={shadowsEnabled}>
              <boxGeometry args={[2.5, 0.12, 1.1]} />
              <meshStandardMaterial color="#8B5E3C" roughness={0.55} />
            </mesh>
            <mesh position={[0, 1.05, 0]}>
              <coneGeometry args={[0.24, 0.22, 12]} />
              <meshStandardMaterial
                color="#10B981"
                emissive="#059669"
                emissiveIntensity={0.5}
              />
            </mesh>
          </group>
        ))}

        {/* Lõi AI Hologram & 2 Trạm Robot AI */}
        <group
          position={[CITY_LANDMARKS.aiCore.x, 0, CITY_LANDMARKS.aiCore.z]}
          onClick={(e) => {
            e.stopPropagation();
            onAiCore();
          }}
        >
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.9, 1.05, 0.9, 18]} />
            <meshStandardMaterial color="#1E293B" roughness={0.4} />
          </mesh>
          <mesh ref={aiCoreRingRef} position={[0, 1.55, 0]}>
            <octahedronGeometry args={[0.62, 0]} />
            <meshStandardMaterial
              color="#22D3EE"
              emissive="#06B6D4"
              emissiveIntensity={0.8}
            />
          </mesh>
          <SpritePillLabel
            position={[0, 2.6, 0]}
            text="🤖 Phòng Lab AI"
            subtext="[E] Nhận ý tưởng AI"
            borderHex="#22D3EE"
          />
        </group>
        {[
          [-48.2, -13.6],
          [-41.4, -13.6],
        ].map(([lx, lz], idx) => (
          <group key={`lab-t-${idx}`} position={[lx, 0, lz]}>
            <mesh position={[0, 0.72, 0]} castShadow={shadowsEnabled}>
              <boxGeometry args={[2.5, 0.12, 1.1]} />
              <meshStandardMaterial color="#334155" roughness={0.45} />
            </mesh>
            <mesh position={[0, 1.02, -0.1]}>
              <boxGeometry args={[0.42, 0.48, 0.35]} />
              <meshStandardMaterial color="#38BDF8" roughness={0.35} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ===================== 2. KHU ĐÔNG-BẮC: TÒA CYBER ARCADE & HIÊN CAFE GÓC PHỐ ===================== */}
      <group>
        <mesh
          position={[21.0, 0.03, -26.5]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow={shadowsEnabled}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[24.2, 20.6]} />
          <meshStandardMaterial color="#1B2E40" roughness={0.68} />
        </mesh>
        {/* Tường hậu đặc cho Tòa Cyber Arcade (khớp 100% với city-arcade-backwall) */}
        <mesh position={[21.0, 2.2, -36.4]}>
          <boxGeometry args={[24.4, 4.4, 0.42]} />
          <meshStandardMaterial color="#162231" roughness={0.55} />
        </mesh>
        {/* Mặt kính Kiến trúc Cyber Slate cho Tòa Arcade chừa đúng Cửa trượt `door-arcade` tại x=21, z=-16.2 */}
        <ArchitecturalGlassWall
          x={14.15}
          z={-16.2}
          length={10.3}
          axis="x"
          height={3.2}
          baseColor="#1E293B"
          trimColor="#38BDF8"
          glassColor="#F472B6"
        />
        <ArchitecturalGlassWall
          x={27.85}
          z={-16.2}
          length={10.3}
          axis="x"
          height={3.2}
          baseColor="#1E293B"
          trimColor="#38BDF8"
          glassColor="#F472B6"
        />
        <ArchitecturalGlassWall
          x={9.0}
          z={-26.3}
          length={20.2}
          axis="z"
          height={3.2}
          baseColor="#1E293B"
          trimColor="#334155"
          glassColor="#38BDF8"
        />
        <ArchitecturalGlassWall
          x={33.0}
          z={-26.3}
          length={20.2}
          axis="z"
          height={3.2}
          baseColor="#1E293B"
          trimColor="#334155"
          glassColor="#38BDF8"
        />

        <group
          position={[
            CITY_LANDMARKS.arcadeOrigin.x,
            0,
            CITY_LANDMARKS.arcadeOrigin.z,
          ]}
        >
          <ArcadeRoom3D
            width={23.6}
            shadowsEnabled={shadowsEnabled}
            topChampionLabel={arcadeChampionLabel}
            onSelectArcadeMachine={onSelectArcadeMachine}
            onOpenHallOfFame={onOpenHallOfFame}
          />
        </group>

        {/* Sân hiên lát gạch Quán Cafe Thảo luận Nhóm & Mái hiên sọc Châu Âu */}
        <mesh
          position={[21.0, 0.03, -11.4]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[24.2, 8.8]} />
          <meshStandardMaterial color="#EFE3CE" roughness={0.78} />
        </mesh>
        {/* Mái hiên sọc Cam Terracotta & Kem gắn dọc mặt tiền Quầy Cafe / Boba */}
        {[0, 1, 2, 3, 4, 5].map((si) => (
          <mesh
            key={`awn-L-${si}`}
            position={[10.8 + si * 1.4, 2.95, -14.8]}
            rotation={[0.24, 0, 0]}
          >
            <boxGeometry args={[1.38, 0.08, 2.2]} />
            <meshStandardMaterial
              color={si % 2 === 0 ? "#E07A5F" : "#FAF7F0"}
              roughness={0.65}
            />
          </mesh>
        ))}
        {[0, 1, 2, 3, 4, 5].map((si) => (
          <mesh
            key={`awn-R-${si}`}
            position={[24.2 + si * 1.4, 2.95, -14.8]}
            rotation={[0.24, 0, 0]}
          >
            <boxGeometry args={[1.38, 0.08, 2.2]} />
            <meshStandardMaterial
              color={si % 2 === 0 ? "#2A9D8F" : "#FAF7F0"}
              roughness={0.65}
            />
          </mesh>
        ))}

        {/* Quầy Barista Cafe */}
        <group
          position={[CITY_LANDMARKS.cafeBar.x, 0, CITY_LANDMARKS.cafeBar.z]}
          onClick={(e) => {
            e.stopPropagation();
            onCoffeeBar();
          }}
        >
          <mesh position={[0, 0.58, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[3.4, 1.16, 1.3]} />
            <meshStandardMaterial color="#7C5438" roughness={0.55} />
          </mesh>
          <SpritePillLabel
            position={[0, 2.15, 0]}
            text="☕ Cafe Góc Phố"
            subtext="[E] Espresso & Matcha"
            borderHex="#F59E0B"
          />
        </group>

        {/* Quầy Trà Sữa Boba */}
        <group
          position={[CITY_LANDMARKS.bobaBar.x, 0, CITY_LANDMARKS.bobaBar.z]}
          onClick={(e) => {
            e.stopPropagation();
            onTakeBoba();
          }}
        >
          <mesh position={[0, 0.58, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[3.1, 1.16, 1.3]} />
            <meshStandardMaterial color="#F4A261" roughness={0.5} />
          </mesh>
          <SpritePillLabel
            position={[0, 2.15, 0]}
            text="🧋 Trà Sữa CodeLuma"
            subtext="[E] Lấy trà sữa mát"
            borderHex="#FB923C"
          />
        </group>

        {/* 4 Bàn tròn Cafe Nhóm 1–4 có dù che nắng */}
        {[12.0, 18.0, 24.0, 30.0].map((cx, gi) => (
          <group key={`cafe-g-${gi}`} position={[cx, 0, -10.4]}>
            <mesh position={[0, 0.72, 0]} castShadow={shadowsEnabled}>
              <cylinderGeometry args={[0.78, 0.78, 0.1, 16]} />
              <meshStandardMaterial color="#FAF7F0" roughness={0.45} />
            </mesh>
            <mesh position={[0, 1.3, 0]}>
              <cylinderGeometry args={[0.04, 0.05, 2.4, 8]} />
              <meshStandardMaterial color="#78716C" />
            </mesh>
            <mesh position={[0, 2.45, 0]}>
              <coneGeometry args={[1.35, 0.55, 10]} />
              <meshStandardMaterial
                color={gi % 2 === 0 ? "#E07A5F" : "#2A9D8F"}
                roughness={0.6}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* ===================== 3. SẢNH TRIỂN LÃM GALLERY & SÂN KHẤU DEMO DAY (`x: 35.5..51.5`) ===================== */}
      <group>
        <mesh
          position={[43.5, 0.03, -22.5]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[16.2, 27.5]} />
          <meshStandardMaterial color="#F3EFE6" roughness={0.78} />
        </mesh>
        {/* Mặt tiền kính Gallery Triển Lãm chừa đúng `door-expo` tại x=43.5, z=-8.8 */}
        <ArchitecturalGlassWall
          x={38.6}
          z={-8.8}
          length={6.4}
          axis="x"
          baseColor="#EDE6DA"
          trimColor="#D97706"
          glassColor="#FEF3C7"
        />
        <ArchitecturalGlassWall
          x={48.4}
          z={-8.8}
          length={6.4}
          axis="x"
          baseColor="#EDE6DA"
          trimColor="#D97706"
          glassColor="#FEF3C7"
        />
        <mesh position={[43.5, 2.3, -36.4]}>
          <boxGeometry args={[16.2, 4.6, 0.4]} />
          <meshStandardMaterial color="#1E293B" roughness={0.55} />
        </mesh>
        {/* Tường kính 2 cánh Tây & Đông cho Sảnh Triển Lãm (khớp 100% wall-expo-west & wall-expo-east) */}
        <ArchitecturalGlassWall
          x={35.4}
          z={-22.6}
          length={27.6}
          axis="z"
          baseColor="#EDE6DA"
          trimColor="#D97706"
          glassColor="#FEF3C7"
        />
        <ArchitecturalGlassWall
          x={51.6}
          z={-22.6}
          length={27.6}
          axis="z"
          baseColor="#EDE6DA"
          trimColor="#D97706"
          glassColor="#FEF3C7"
        />

        {/* Sân khấu Demo Day */}
        <mesh position={[43.5, 0.18, -34.2]} castShadow={shadowsEnabled}>
          <boxGeometry args={[11.5, 0.36, 3.8]} />
          <meshStandardMaterial color="#334155" roughness={0.5} />
        </mesh>
        <SpritePillLabel
          position={[43.5, 3.1, -35.2]}
          text="🎬 Sân Khấu Demo Day & Triển Lãm"
          subtext="Mở cổng kính [E] xem sản phẩm cuối khóa 3D"
          borderHex="#F59E0B"
          scaleX={3.45}
        />

        {/* Xe Bắp Rang Bơ */}
        <group
          position={[
            CITY_LANDMARKS.popcornStand.x,
            0,
            CITY_LANDMARKS.popcornStand.z,
          ]}
          onClick={(e) => {
            e.stopPropagation();
            onPopcornStand();
          }}
        >
          <mesh position={[0, 0.65, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[1.2, 1.3, 1.1]} />
            <meshStandardMaterial color="#EF4444" roughness={0.45} />
          </mesh>
          <SpritePillLabel
            position={[0, 2.1, 0]}
            text="🍿 Bắp Rang Bơ"
            subtext="[E] Lấy bắp cổ vũ"
            borderHex="#FACC15"
          />
        </group>

        {layout.expoBooths.map((b) => renderExpoBooth(b))}
      </group>

      {/* ===================== 4. KHU TÂY-NAM: CÔNG VIÊN, ĐÀN GUITAR, HỒ CÁ KOI & PHOTO BOOTH ===================== */}
      <group>
        {/* Đường dạo lát đá uốn quanh Công viên */}
        <mesh position={[-33.5, 0.024, 22.0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[8.5, 10.2, 32]} />
          <meshStandardMaterial color="#E7DEC8" roughness={0.85} />
        </mesh>

        <group
          position={[CITY_LANDMARKS.iceCream.x, 0, CITY_LANDMARKS.iceCream.z]}
          onClick={(e) => {
            e.stopPropagation();
            onIceCreamCart();
          }}
        >
          <mesh position={[0, 0.6, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[2.1, 1.1, 1.3]} />
            <meshStandardMaterial color="#FCE7F3" roughness={0.45} />
          </mesh>
          <mesh position={[0, 2.0, 0]}>
            <coneGeometry args={[1.55, 0.72, 12]} />
            <meshStandardMaterial color="#FB7185" roughness={0.5} />
          </mesh>
          <SpritePillLabel
            position={[0, 2.75, 0]}
            text="🍦 Xe Kem Công Viên"
            subtext="[E] Lấy kem mát lạnh"
            borderHex="#FB7185"
          />
        </group>

        {/* Lều Cắm Trại Glamping & Thảm Picnic 4 chỗ Đàn Guitar */}
        <group position={[-46.6, 0, 14.5]} rotation={[0, 0.45, 0]}>
          <mesh position={[0, 1.2, 0]} castShadow={shadowsEnabled}>
            <coneGeometry args={[1.95, 2.4, 4]} />
            <meshStandardMaterial color="#FAF3E0" roughness={0.75} />
          </mesh>
        </group>
        <mesh position={[-41.4, 0.032, 15.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.8, 2.3]} />
          <meshStandardMaterial color="#EF4444" roughness={0.85} />
        </mesh>
        <SpritePillLabel
          position={[-41.4, 1.55, 15.5]}
          text="🎸 Thảm Picnic Guitar"
          subtext="Ngồi ghế bấm [E] gảy đàn"
          borderHex="#34D399"
        />

        {/* Xích đu gỗ đôi công viên */}
        <group position={[-46.2, 0, 28.2]} rotation={[0, Math.PI / 2, 0]}>
          {[-1.3, 1.3].map((sx) => (
            <mesh key={sx} position={[sx, 1.25, 0]}>
              <cylinderGeometry args={[0.08, 0.1, 2.5, 8]} />
              <meshStandardMaterial color="#8B5E3C" />
            </mesh>
          ))}
          <mesh position={[0, 2.45, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.08, 0.08, 2.9, 8]} />
            <meshStandardMaterial color="#8B5E3C" />
          </mesh>
          <mesh position={[0, 0.52, 0]}>
            <boxGeometry args={[1.9, 0.1, 0.52]} />
            <meshStandardMaterial color="#D4A373" />
          </mesh>
        </group>

        {/* 🐟 Hồ Cá Koi Nhật Bản & Cầu Gỗ Đỏ */}
        <group
          position={[CITY_LANDMARKS.koiPond.x, 0, CITY_LANDMARKS.koiPond.z]}
          onClick={(e) => {
            e.stopPropagation();
            onKoiPond();
          }}
        >
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[3.5, 28]} />
            <meshStandardMaterial color="#0EA5E9" roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.24, 0]}>
            <boxGeometry args={[1.8, 0.16, 4.8]} />
            <meshStandardMaterial color="#C8553D" roughness={0.55} />
          </mesh>
          <SpritePillLabel
            position={[0, 2.0, 0]}
            text="🐟 Hồ Cá Koi & Cầu Gỗ"
            subtext="[E] Cho đàn cá Koi ăn"
            borderHex="#38BDF8"
          />
        </group>
        {[0, 1, 2, 3].map((ki) => (
          <mesh
            key={`koi-${ki}`}
            ref={(el) => {
              koiRefs.current[ki] = el;
            }}
          >
            <capsuleGeometry args={[0.08, 0.22, 4, 8]} />
            <meshBasicMaterial color={ki % 2 === 0 ? "#FB923C" : "#F8FAFC"} />
          </mesh>
        ))}

        {/* 4 Ghế băng Công viên */}
        {[
          [-28.5, 9.8, 0],
          [-39.0, 9.8, 0],
          [-38.5, 36.5, Math.PI],
          [-30.5, 36.5, Math.PI],
        ].map(([bx, bz, rot], idx) => (
          <group key={`cb-${idx}`} position={[bx, 0, bz]} rotation={[0, rot, 0]}>
            <mesh position={[0, 0.42, 0]} castShadow={shadowsEnabled}>
              <boxGeometry args={[2.2, 0.12, 0.65]} />
              <meshStandardMaterial color="#B5835A" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.76, -0.28]}>
              <boxGeometry args={[2.2, 0.48, 0.1]} />
              <meshStandardMaterial color="#9C6644" roughness={0.6} />
            </mesh>
          </group>
        ))}

        {/* 📸 Khu Photo Booth Thảm Đỏ */}
        <group
          position={[
            CITY_LANDMARKS.photoBooth.x,
            0,
            CITY_LANDMARKS.photoBooth.z,
          ]}
        >
          <mesh position={[0, 0.03, 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[6.6, 4.4]} />
            <meshStandardMaterial color="#DC2626" roughness={0.8} />
          </mesh>
          <mesh position={[0, 1.85, -1.5]} castShadow={shadowsEnabled}>
            <boxGeometry args={[6.4, 3.3, 0.18]} />
            <meshStandardMaterial color="#1E293B" />
          </mesh>
          <mesh position={[0, 1.85, -1.39]}>
            <planeGeometry args={[6.1, 3.0]} />
            <meshBasicMaterial map={photoBoothTex} />
          </mesh>
        </group>
      </group>

      {/* ===================== 5. KHU NAM TRUNG TÂM: SÂN VẬN ĐỘNG BÓNG ĐÁ 3-5-7 (0 CHỚP NHÁY!) ===================== */}
      <group>
        {Array.from({ length: stripeCount }, (_, idx) => (
          <mesh
            key={`turf-${idx}`}
            position={[
              CITY_SOCCER_357_BOUNDS.minX + stripeW / 2 + idx * stripeW,
              0.035,
              pitchCz,
            ]}
            rotation={[-Math.PI / 2, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onFloorClick(e.point.clone());
            }}
          >
            <planeGeometry args={[stripeW, pitchD]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? "#43A047" : "#4CAF50"}
              roughness={0.86}
            />
          </mesh>
        ))}

        {/* Hàng rào thể thao thấp bao mặt Bắc sân bóng chừa đúng `door-stadium` tại x=-3.4, z=16.4 */}
        <ArchitecturalGlassWall
          x={-9.9}
          z={16.4}
          length={9.8}
          axis="x"
          height={1.45}
          baseColor="#1E293B"
          trimColor="#22C55E"
          glassColor="#86EFAC"
        />
        <ArchitecturalGlassWall
          x={6.5}
          z={16.4}
          length={16.6}
          axis="x"
          height={1.45}
          baseColor="#1E293B"
          trimColor="#22C55E"
          glassColor="#86EFAC"
        />
        {/* Hàng rào bao Tây, Đông & Nam Sân Bóng Đá (chừa cổng Nam rộng 4.4m tại x ∈ [-2.2..2.2]) */}
        <ArchitecturalGlassWall
          x={-14.8}
          z={26.0}
          length={19.2}
          axis="z"
          height={1.45}
          baseColor="#1E293B"
          trimColor="#22C55E"
          glassColor="#86EFAC"
        />
        <ArchitecturalGlassWall
          x={14.8}
          z={26.0}
          length={19.2}
          axis="z"
          height={1.45}
          baseColor="#1E293B"
          trimColor="#22C55E"
          glassColor="#86EFAC"
        />
        <ArchitecturalGlassWall
          x={-8.5}
          z={35.55}
          length={12.6}
          axis="x"
          height={1.45}
          baseColor="#1E293B"
          trimColor="#22C55E"
          glassColor="#86EFAC"
        />
        <ArchitecturalGlassWall
          x={8.5}
          z={35.55}
          length={12.6}
          axis="x"
          height={1.45}
          baseColor="#1E293B"
          trimColor="#22C55E"
          glassColor="#86EFAC"
        />

        {/* Vạch vôi trắng sân bóng có polygonOffset chống chớp nháy */}
        <mesh position={[0, 0.055, pitchCz]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.12, pitchD]} />
          <meshBasicMaterial
            color="#FFFFFF"
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
          />
        </mesh>
        <mesh position={[0, 0.055, pitchCz]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.1, 2.24, 32]} />
          <meshBasicMaterial
            color="#FFFFFF"
            side={THREE.DoubleSide}
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
          />
        </mesh>
        {[CITY_SOCCER_357_BOUNDS.minZ, CITY_SOCCER_357_BOUNDS.maxZ].map((bz) => (
          <mesh key={bz} position={[0, 0.055, bz]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[pitchW, 0.12]} />
            <meshBasicMaterial
              color="#FFFFFF"
              polygonOffset
              polygonOffsetFactor={-2}
              polygonOffsetUnits={-2}
            />
          </mesh>
        ))}
        {[CITY_SOCCER_357_BOUNDS.minX, CITY_SOCCER_357_BOUNDS.maxX].map((bx) => (
          <mesh key={bx} position={[bx, 0.055, pitchCz]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.12, pitchD]} />
            <meshBasicMaterial
              color="#FFFFFF"
              polygonOffset
              polygonOffsetFactor={-2}
              polygonOffsetUnits={-2}
            />
          </mesh>
        ))}

        {/* 4 Cờ phạt góc sân bóng */}
        {[
          [CITY_SOCCER_357_BOUNDS.minX, CITY_SOCCER_357_BOUNDS.minZ],
          [CITY_SOCCER_357_BOUNDS.maxX, CITY_SOCCER_357_BOUNDS.minZ],
          [CITY_SOCCER_357_BOUNDS.minX, CITY_SOCCER_357_BOUNDS.maxZ],
          [CITY_SOCCER_357_BOUNDS.maxX, CITY_SOCCER_357_BOUNDS.maxZ],
        ].map(([fx, fz], fi) => (
          <group key={`cflag-${fi}`} position={[fx, 0, fz]}>
            <mesh position={[0, 0.55, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 1.1, 6]} />
              <meshStandardMaterial color="#FFFFFF" />
            </mesh>
            <mesh position={[0.14, 0.98, 0]}>
              <boxGeometry args={[0.26, 0.18, 0.02]} />
              <meshBasicMaterial color={fi % 2 === 0 ? "#FACC15" : "#EF4444"} />
            </mesh>
          </group>
        ))}

        {/* 2 Khung thành lớn */}
        {[
          { gx: CITY_SOCCER_357_BOUNDS.leftGoalX, dir: -1, col: "#38BDF8" },
          { gx: CITY_SOCCER_357_BOUNDS.rightGoalX, dir: 1, col: "#FB923C" },
        ].map(({ gx, dir, col }, idx) => {
          const gw = CITY_SOCCER_357_BOUNDS.goalMaxZ - CITY_SOCCER_357_BOUNDS.goalMinZ;
          return (
            <group key={idx} position={[gx, 0, pitchCz]}>
              {[-gw / 2, gw / 2].map((gz) => (
                <mesh key={gz} position={[0, 1.2, gz]} castShadow={shadowsEnabled}>
                  <cylinderGeometry args={[0.08, 0.08, 2.4, 10]} />
                  <meshStandardMaterial color="#FFFFFF" />
                </mesh>
              ))}
              <mesh position={[0, 2.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.08, 0.08, gw + 0.16, 10]} />
                <meshStandardMaterial color="#FFFFFF" />
              </mesh>
              <mesh position={[dir * 0.7, 1.2, 0]}>
                <boxGeometry args={[1.35, 2.35, gw]} />
                <meshStandardMaterial
                  color={col}
                  transparent
                  opacity={0.18}
                  wireframe
                />
              </mesh>
            </group>
          );
        })}

        {/* Bàn Chiến Thuật & Bảng Tỉ Số Sân Bóng Đá */}
        <group
          position={[
            CITY_LANDMARKS.soccerBoard.x,
            0,
            CITY_LANDMARKS.soccerBoard.z,
          ]}
          onClick={(e) => {
            e.stopPropagation();
            onOpenSoccerBoard();
          }}
        >
          <mesh position={[0, 0.55, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[2.3, 1.1, 1.1]} />
            <meshStandardMaterial color="#1E293B" roughness={0.5} />
          </mesh>
          <SpritePillLabel
            position={[0, 2.2, 0]}
            text={`⚽ XANH ${soccerBall.scoreLeft} : ${soccerBall.scoreRight} CAM`}
            subtext="[E] Bảng Bóng Đá · [F] Sút mạnh"
            borderHex="#22C55E"
            scaleX={3.3}
          />
        </group>

        {/* 2 Băng ghế Khu Kỹ Thuật Đội Xanh & Đội Cam */}
        {[
          { cx: -8.6, col: "#0284C7" },
          { cx: 7.3, col: "#EA580C" },
        ].map(({ cx, col }, idx) => (
          <group key={idx} position={[cx, 0, 14.1]}>
            <mesh position={[0, 0.38, 0]} castShadow={shadowsEnabled}>
              <boxGeometry args={[5.0, 0.14, 0.7]} />
              <meshStandardMaterial color={col} roughness={0.55} />
            </mesh>
            <mesh position={[0, 1.85, -0.1]}>
              <boxGeometry args={[5.3, 0.14, 1.4]} />
              <meshStandardMaterial color={col} roughness={0.55} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ===================== 6. KHU ĐÔNG-NAM BỜ BIỂN: HỒ BƠI RESORT, CỔNG PERGOLA & QUẦY DỪA ===================== */}
      <group>
        <mesh
          position={[34.5, 0.03, 24.0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[29.0, 28.0]} />
          <meshStandardMaterial color="#F2EAE0" roughness={0.65} />
        </mesh>

        {/* Bờ Tường Gỗ & Kính Resort bao quanh Khu Hồ Bơi chừa đúng Cổng `door-pool` (x=26.0, z=9.8) */}
        <ArchitecturalGlassWall
          x={22.2}
          z={9.8}
          length={4.4}
          axis="x"
          height={1.65}
          baseColor="#D4A373"
          trimColor="#8B5E3C"
          glassColor="#A5F3FC"
        />
        <ArchitecturalGlassWall
          x={38.2}
          z={9.8}
          length={21.2}
          axis="x"
          height={1.65}
          baseColor="#D4A373"
          trimColor="#8B5E3C"
          glassColor="#A5F3FC"
        />
        <ArchitecturalGlassWall
          x={20.0}
          z={23.7}
          length={27.8}
          axis="z"
          height={1.65}
          baseColor="#D4A373"
          trimColor="#8B5E3C"
          glassColor="#A5F3FC"
        />

        {/* Lòng nước Hồ Bơi 4 làn êm dịu */}
        <mesh
          position={[poolCx, 0.06, poolCz]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={causticWaterMat}
          onClick={(e) => {
            e.stopPropagation();
            onFloorClick(e.point.clone());
          }}
        >
          <planeGeometry args={[poolW, poolD]} />
        </mesh>

        {[poolCz - 2.8, poolCz, poolCz + 2.8].map((lz, idx) => (
          <group key={idx} position={[poolCx, 0.1, lz]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.025, 0.025, poolW - 0.4, 6]} />
              <meshBasicMaterial color="#E2E8F0" />
            </mesh>
          </group>
        ))}

        {/* Cầu Nhảy Lò Xo Hồ Bơi */}
        <group position={[23.4, 0, 22.75]}>
          <mesh position={[-0.6, 0.28, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[1.0, 0.56, 1.2]} />
            <meshStandardMaterial color="#E2E8F0" />
          </mesh>
          <mesh position={[0.45, 0.58, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[2.2, 0.1, 0.85]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.4} />
          </mesh>
          <SpritePillLabel
            position={[0.2, 1.65, 0]}
            text="🏊 Cầu Nhảy Lò Xo"
            subtext="Chạy lên bật nhảy xuống hồ!"
            borderHex="#38BDF8"
          />
        </group>

        {/* Cầu trượt nước & Phao bơi */}
        <group position={[22.8, 0, 14.0]}>
          <mesh position={[0, 1.6, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[1.9, 3.2, 1.9]} />
            <meshStandardMaterial color="#0284C7" roughness={0.45} />
          </mesh>
          <mesh position={[2.0, 1.35, 1.8]} rotation={[0.42, -0.6, -0.35]}>
            <boxGeometry args={[1.15, 0.24, 4.8]} />
            <meshStandardMaterial color="#FACC15" roughness={0.35} />
          </mesh>
        </group>

        <group
          ref={(el) => {
            poolFloatiesRef.current[0] = el;
          }}
          position={[poolCx - 3.2, 0.1, poolCz + 1.2]}
        >
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.52, 0.17, 10, 20]} />
            <meshStandardMaterial color="#FACC15" roughness={0.35} />
          </mesh>
        </group>
        <group
          ref={(el) => {
            poolFloatiesRef.current[1] = el;
          }}
          position={[poolCx + 3.2, 0.1, poolCz - 1.2]}
        >
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.52, 0.17, 10, 20]} />
            <meshStandardMaterial color="#FB7185" roughness={0.35} />
          </mesh>
        </group>

        {/* 6 Ghế nằm tắm nắng kèm Dù Resort */}
        {[
          [44.2, 18.5, -Math.PI / 2, "#FB7185"],
          [44.2, 22.5, -Math.PI / 2, "#38BDF8"],
          [44.2, 26.5, -Math.PI / 2, "#FBBF24"],
          [28.5, 13.5, 0, "#34D399"],
          [33.0, 13.5, 0, "#FB7185"],
          [37.5, 13.5, 0, "#38BDF8"],
        ].map(([lx, lz, rot, col], idx) => (
          <group
            key={`pl-${idx}`}
            position={[lx as number, 0, lz as number]}
            rotation={[0, rot as number, 0]}
          >
            <mesh position={[0, 0.22, 0]} castShadow={shadowsEnabled}>
              <boxGeometry args={[0.92, 0.14, 2.0]} />
              <meshStandardMaterial color="#FAF7F0" roughness={0.5} />
            </mesh>
            <group position={[0.82, 0, -0.35]}>
              <mesh position={[0, 1.2, 0]}>
                <cylinderGeometry args={[0.04, 0.05, 2.4, 8]} />
                <meshStandardMaterial color="#E2E8F0" />
              </mesh>
              <mesh position={[0, 2.4, 0]}>
                <coneGeometry args={[1.35, 0.52, 10]} />
                <meshStandardMaterial color={col as string} roughness={0.55} />
              </mesh>
            </group>
          </group>
        ))}

        {/* Quầy Dừa Tươi Tiki Bar Hồ Bơi */}
        <group
          position={[CITY_LANDMARKS.poolBar.x, 0, CITY_LANDMARKS.poolBar.z]}
          onClick={(e) => {
            e.stopPropagation();
            onPoolBar();
          }}
        >
          <mesh position={[0, 0.58, 0]} castShadow={shadowsEnabled}>
            <boxGeometry args={[3.2, 1.16, 1.8]} />
            <meshStandardMaterial color="#C89F74" roughness={0.65} />
          </mesh>
          <mesh position={[0, 2.25, 0]}>
            <coneGeometry args={[2.35, 1.05, 6]} />
            <meshStandardMaterial color="#D4A359" roughness={0.8} />
          </mesh>
          <SpritePillLabel
            position={[0, 3.15, 0]}
            text="🥥 Quầy Dừa Tươi Bờ Biển"
            subtext="[E] Giải khát hồ bơi"
            borderHex="#22D3EE"
          />
        </group>

        {/* Hàng Dừa Cong Nhiệt Đới Bờ Biển */}
        {[
          [21.2, 37.5, 0.7],
          [29.5, 38.2, -0.4],
          [48.2, 37.2, -1.2],
          [48.5, 12.0, -2.0],
        ].map(([px, pz, yaw], idx) => (
          <RealisticPalmTree3D
            key={`cpalm-${idx}`}
            position={[px, 0, pz]}
            leanYaw={yaw}
            scale={0.96}
            shadowsEnabled={shadowsEnabled}
          />
        ))}
      </group>

      {/* ===================== 7. HỆ THỐNG 6 CỬA 3D, ĐÈN GIAO THÔNG + XE ĐIỆN, 10 NPC ĐI BỘ & TINH THỂ ===================== */}
      {CITY_DOORS.map((door) => (
        <InteractiveCityDoor3D
          key={door.id}
          door={door}
          isOpen={Boolean(openDoors[door.id])}
          onToggle={onToggleDoor}
        />
      ))}

      <CityTrafficAndShuttles3D
        shadowsEnabled={shadowsEnabled}
        shuttlesRef={shuttlesRef}
        onBoardShuttle={onBoardShuttle}
      />
      <CityPedestrians3D
        npcPositionsRef={npcPositionsRef}
        selfPosRef={selfPosRef}
        onTalkNpc={onTalkNpc}
      />
      <CityCrystalsBusStopsAndPier3D
        collectedCrystals={collectedCrystals}
        shadowsEnabled={shadowsEnabled}
        onTakeBusStop={onTakeBusStop}
        onFloorClick={onFloorClick}
      />
      <CityGrabbablesLayer3D
        propsList={grabbableProps}
        grabbablesRef={grabbablesRef}
        draggingPropIdRef={draggingPropIdRef}
        onGrabProp={onGrabProp}
        onFinishMouseDragProp={onFinishMouseDragProp}
      />

      {onOpenVenueHub && (
        <CityOuterDistricts3D
          shadowsEnabled={shadowsEnabled}
          onFloorClick={onFloorClick}
          onOpenVenueHub={onOpenVenueHub}
          onBoardCraft={onBoardCraft}
        />
      )}

      {/* Tổ hợp Đường Bờ Biển Địa Trung Hải · Vịnh Bãi Tắm Cát Vàng · Hải Đăng & Chòi Hoàng Hôn 360° */}
      <CityCoastline3D
        timeOfDay={timeOfDay}
        shadowsEnabled={shadowsEnabled}
        onFloorClick={onFloorClick}
      />

      {/* Cây xanh đô thị điểm xuyết dọc đại lộ & công viên */}
      {cityTrees.map(([tx, tz, col], idx) => (
        <group key={`ctree-${idx}`} position={[tx, 0, tz]}>
          <mesh position={[0, 1.1, 0]} castShadow={shadowsEnabled}>
            <cylinderGeometry args={[0.18, 0.28, 2.2, 8]} />
            <meshStandardMaterial color="#6F4E37" />
          </mesh>
          <mesh position={[0, 2.65, 0]} castShadow={shadowsEnabled}>
            <dodecahedronGeometry args={[1.35, 1]} />
            <meshStandardMaterial color={col} roughness={0.75} />
          </mesh>
        </group>
      ))}
    </group>
  );
});
