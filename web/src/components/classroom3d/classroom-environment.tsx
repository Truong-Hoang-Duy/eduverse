"use client";

import { SoftShadows, Sparkles, Stars } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  memo,
  type MutableRefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from "react";
import * as THREE from "three";

import type { ArcadeMachineId } from "@/lib/classroom3d/arcade-machines";
import type { CityFleetCraftId } from "@/lib/classroom3d/city-fleet";
import type { GrabbablePropEntity } from "@/lib/classroom3d/city-grabbables";
import {
  createInitialCityShuttles,
  type CityDoorId,
  type CityShuttleState,
} from "@/lib/classroom3d/city-life";
import { DESK_STATION_BY_ID } from "@/lib/classroom3d/desk-stations";
import { get3DThemePalette } from "@/lib/classroom3d/emotes";
import { getGraphicsPresetConfig } from "@/lib/classroom3d/graphics-preset";
import {
  WHITEBOARD_POS,
  type ClassroomLayout,
} from "@/lib/classroom3d/layout";
import type {
  CityVenueHubId,
  ClassroomProjectItem,
  ExpoBoothSlot,
  GraphicsQuality,
  MapThemeId,
  MiniGameState,
  RoomMode,
  RoomZone,
  SoccerBallState,
  TimeOfDay,
  WhiteboardStroke,
} from "@/lib/classroom3d/types";
import type { CourseTrackKey } from "@/lib/course-theme";

import {
  createDeskStationScreenTexture,
  createOakFloorTexture,
  createPhotoBoothTexture,
  drawExpoBoothCanvas,
  drawMainTvCanvas,
  drawWhiteboardCanvas,
} from "./canvas-textures";
import { FloatingClouds3D } from "./classroom-props";
import { CodeLumaCity3D } from "./codeluma-city-3d";
import { getPolishedTerrazzoPBR } from "./pbr-textures";
import { WorldPanorama3D } from "./world-panorama-3d";

/**
 * Đèn Mặt Trời Đổ Bóng Sắc Nét Gấp 9 Lần Bám Theo Nhân Vật (Texel-Snapped Player-Following Sun Light):
 * Thay vì trải bản đồ bóng 2048px ra toàn đảo 232m (khiến bóng bị răng cưa mờ), khung bóng ±38m
 * tự trượt mượt theo vị trí nhân vật kèm khóa lưới điểm ảnh (Texel Snapping -> 0 rung bóng khi đi bộ!).
 */
function FollowSunShadowLight3D({
  sunPosition,
  sunColor,
  sunIntensity,
  shadowsEnabled,
  shadowMapSize,
  followRadius,
  zone,
  selfPosRef,
}: {
  sunPosition: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  followRadius: number;
  zone: RoomZone;
  selfPosRef: MutableRefObject<{ x: number; y?: number; z: number }>;
}) {
  const lightRef = useRef<THREE.DirectionalLight>(null);
  const targetObj = useMemo(() => new THREE.Object3D(), []);
  const radius = zone === "city" ? followRadius : 22;

  useFrame(() => {
    const light = lightRef.current;
    if (!light) return;
    if (zone !== "city") {
      light.position.set(sunPosition[0], sunPosition[1], sunPosition[2]);
      targetObj.position.set(0, 0, 0);
      targetObj.updateMatrixWorld();
      return;
    }

    // Khóa tọa độ tâm bóng theo bội số kích thước Texel để bóng cây/tường đứng yên tuyệt đối khi di chuyển
    const texelStep = Math.max(0.25, (radius * 2) / Math.max(512, shadowMapSize));
    const snapX = Math.round(selfPosRef.current.x / texelStep) * texelStep;
    const snapZ = Math.round(selfPosRef.current.z / texelStep) * texelStep;

    targetObj.position.set(snapX, 0, snapZ);
    targetObj.updateMatrixWorld();
    light.position.set(
      snapX + sunPosition[0],
      sunPosition[1],
      snapZ + sunPosition[2]
    );
  });

  return (
    <>
      <primitive object={targetObj} />
      <directionalLight
        ref={lightRef}
        target={targetObj}
        position={sunPosition}
        color={sunColor}
        intensity={sunIntensity * 1.12}
        castShadow={shadowsEnabled}
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-bias={-0.00032}
        shadow-normalBias={0.026}
        shadow-camera-near={1}
        shadow-camera-far={180}
        shadow-camera-left={-radius}
        shadow-camera-right={radius}
        shadow-camera-top={radius}
        shadow-camera-bottom={-radius}
      />
    </>
  );
}

/** Hạt bụi nắng / đom đóm khí quyển lơ lửng quanh khu vực người chơi (1 GPU Draw Call, 0 CPU). */
function AtmosphericLightMotes3D({
  timeOfDay,
  selfPosRef,
}: {
  timeOfDay: TimeOfDay;
  selfPosRef: MutableRefObject<{ x: number; y?: number; z: number }>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!groupRef.current) return;
    // Cập nhật theo ô 12m để các hạt bay tự nhiên không bị trượt theo bước chân
    const gx = Math.round(selfPosRef.current.x / 12) * 12;
    const gz = Math.round(selfPosRef.current.z / 12) * 12;
    groupRef.current.position.set(gx, 2.2, gz);
  });

  const isNight = timeOfDay === "studio_night";
  const isSunset = timeOfDay === "sunset";

  return (
    <group ref={groupRef}>
      <Sparkles
        count={isNight ? 56 : 38}
        scale={[36, 8, 36]}
        size={isNight ? 2.8 : 2.1}
        speed={0.28}
        opacity={isNight ? 0.72 : 0.42}
        color={isNight ? "#67E8F9" : isSunset ? "#FDE68A" : "#FEF9C3"}
      />
    </group>
  );
}

/** Gộp bàn gỗ sồi + màn hình riêng từng trạm game/ứng dụng + bàn phím + ghế xanh xô thơm (Sage). */
function InstancedDesks({
  desks,
  mapTheme,
  castShadow,
  onClickDeskMonitor,
}: {
  desks: ClassroomLayout["desks"];
  mapTheme: MapThemeId;
  castShadow: boolean;
  onClickDeskMonitor: (seatId: string) => void;
}) {
  const topRef = useRef<THREE.InstancedMesh>(null);
  const monitorRef = useRef<THREE.InstancedMesh>(null);
  const kbRef = useRef<THREE.InstancedMesh>(null);
  const chairRef = useRef<THREE.InstancedMesh>(null);

  // Mỗi bàn máy vẽ 1 CanvasTexture màn hình RIÊNG (16 game/app khác nhau hoàn toàn!)
  const deskScreenTextures = useMemo(() => {
    const map = new Map<string, THREE.CanvasTexture>();
    for (const d of desks) {
      const station = DESK_STATION_BY_ID[d.stationId];
      map.set(d.id, createDeskStationScreenTexture(station, d.deskNumber));
    }
    return map;
  }, [desks]);

  useEffect(
    () => () => {
      for (const tex of deskScreenTextures.values()) tex.dispose();
    },
    [deskScreenTextures]
  );

  useEffect(() => {
    const dummy = new THREE.Object3D();
    desks.forEach((d, i) => {
      dummy.position.set(d.x, 0.74, d.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      topRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(d.x, 1.18, d.z - 0.16);
      dummy.updateMatrix();
      monitorRef.current?.setMatrixAt(i, dummy.matrix);

      // Bàn phím nhỏ xinh trên mặt bàn
      dummy.position.set(d.x, 0.805, d.z + 0.16);
      dummy.updateMatrix();
      kbRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(d.x, 0.42, d.z + 0.95);
      dummy.updateMatrix();
      chairRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (topRef.current) topRef.current.instanceMatrix.needsUpdate = true;
    if (monitorRef.current) monitorRef.current.instanceMatrix.needsUpdate = true;
    if (kbRef.current) kbRef.current.instanceMatrix.needsUpdate = true;
    if (chairRef.current) chairRef.current.instanceMatrix.needsUpdate = true;
  }, [desks]);

  if (desks.length === 0) return null;

  const deskColor =
    mapTheme === "space_station"
      ? "#2C4257"
      : mapTheme === "cyber_ocean"
        ? "#1C4357"
        : mapTheme === "kyoto_zen"
          ? "#D8BA92"
          : mapTheme === "nordic_glass"
            ? "#F5F2EC"
            : mapTheme === "creative_park"
              ? "#E6C7A2"
              : "#F3E5D0";

  const chairColor =
    mapTheme === "space_station"
      ? "#38BDF8"
      : mapTheme === "cyber_ocean"
        ? "#2EC4B6"
        : mapTheme === "kyoto_zen"
          ? "#C8553D"
          : mapTheme === "nordic_glass"
            ? "#5FA8D3"
            : "#7E9A81"; // Xanh xô thơm Japandi dịu mắt!

  return (
    <group>
      <instancedMesh
        ref={topRef}
        args={[undefined, undefined, desks.length]}
        castShadow={castShadow}
        receiveShadow
      >
        <boxGeometry args={[1.95, 0.1, 0.88]} />
        <meshStandardMaterial color={deskColor} roughness={0.48} />
      </instancedMesh>

      {desks.map((d) => {
        const station = DESK_STATION_BY_ID[d.stationId];
        const screenTex = deskScreenTextures.get(d.id);
        return (
          <group key={d.id} position={[d.x, 0, d.z]}>
            <mesh position={[-0.84, 0.36, 0]}>
              <boxGeometry args={[0.075, 0.72, 0.72]} />
              <meshStandardMaterial color="#8A96A0" roughness={0.5} />
            </mesh>
            <mesh position={[0.84, 0.36, 0]}>
              <boxGeometry args={[0.075, 0.72, 0.72]} />
              <meshStandardMaterial color="#8A96A0" roughness={0.5} />
            </mesh>
            {/* Chân đế màn hình gọn */}
            <mesh position={[0, 0.82, -0.16]}>
              <cylinderGeometry args={[0.04, 0.08, 0.16, 8]} />
              <meshStandardMaterial color="#475569" />
            </mesh>
            {/* Màn hình 3D riêng biệt của từng trạm game/app — click thẳng để mở! */}
            <mesh
              position={[0, 1.18, -0.112]}
              onClick={(e) => {
                e.stopPropagation();
                onClickDeskMonitor(d.seatId);
              }}
            >
              <planeGeometry args={[1.0, 0.56]} />
              <meshBasicMaterial map={screenTex} />
            </mesh>
            {/* Đèn LED trạng thái nhỏ đổi màu theo từng game */}
            <mesh position={[0.45, 0.89, -0.115]}>
              <sphereGeometry args={[0.02, 8, 8]} />
              <meshBasicMaterial color={station.accentHex} />
            </mesh>
          </group>
        );
      })}

      <instancedMesh
        ref={monitorRef}
        args={[undefined, undefined, desks.length]}
        castShadow={castShadow}
      >
        <boxGeometry args={[1.08, 0.64, 0.08]} />
        <meshStandardMaterial color="#2D3338" roughness={0.35} metalness={0.25} />
      </instancedMesh>

      <instancedMesh ref={kbRef} args={[undefined, undefined, desks.length]}>
        <boxGeometry args={[0.62, 0.03, 0.22]} />
        <meshStandardMaterial color="#334155" roughness={0.45} />
      </instancedMesh>

      <instancedMesh
        ref={chairRef}
        args={[undefined, undefined, desks.length]}
        castShadow={castShadow}
      >
        <cylinderGeometry args={[0.32, 0.28, 0.14, 14]} />
        <meshStandardMaterial color={chairColor} roughness={0.55} />
      </instancedMesh>
    </group>
  );
}

/** Gian trưng bày sản phẩm 3D đặt rộng rãi trong Sảnh Triển lãm (`expo`). */
function ExpoBooth3D({
  booth,
  accentHex,
  onOpenProject,
}: {
  booth: ExpoBoothSlot;
  accentHex: string;
  onOpenProject: (projectId: string) => void;
}) {
  const { canvas, texture } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 384;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return { canvas: c, texture: t };
  }, []);

  useEffect(() => () => texture.dispose(), [texture]);

  useEffect(() => {
    let active = true;
    const renderTex = (img: HTMLImageElement | null) => {
      if (!active) return;
      drawExpoBoothCanvas(canvas, {
        projectName: booth.projectName,
        studentName: booth.studentName,
        accentHex,
        hasProject: Boolean(booth.projectId),
        coverImage: img,
      });
      texture.needsUpdate = true;
    };

    renderTex(null);
    if (booth.coverImageUrl) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => renderTex(img);
      img.onerror = () => renderTex(null);
      img.src = booth.coverImageUrl;
    }
    return () => {
      active = false;
    };
  }, [
    accentHex,
    booth.coverImageUrl,
    booth.projectId,
    booth.projectName,
    booth.studentName,
    canvas,
    texture,
  ]);

  return (
    <group
      position={[booth.x, 0, booth.z]}
      rotation={[0, booth.yaw, 0]}
      onClick={(e) => {
        if (booth.projectId) {
          e.stopPropagation();
          onOpenProject(booth.projectId);
        }
      }}
    >
      {/* Bục gỗ sồi sáng + viền đèn Teal thanh lịch */}
      <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.0, 1.04, 1.25]} />
        <meshStandardMaterial color="#DFC8AC" roughness={0.48} />
      </mesh>
      <mesh position={[0, 1.07, 0]}>
        <boxGeometry args={[2.08, 0.06, 1.32]} />
        <meshStandardMaterial
          color={booth.projectId ? accentHex : "#94A3B8"}
          emissive={booth.projectId ? accentHex : "#000000"}
          emissiveIntensity={booth.projectId ? 0.45 : 0}
        />
      </mesh>
      <mesh position={[0, 2.2, -0.25]} castShadow>
        <boxGeometry args={[2.12, 1.58, 0.14]} />
        <meshStandardMaterial color="#2D3338" roughness={0.3} />
      </mesh>
      <mesh position={[0, 2.2, -0.17]}>
        <planeGeometry args={[1.96, 1.42]} />
        <meshBasicMaterial map={texture} />
      </mesh>
    </group>
  );
}

/** Bảng trắng kiến trúc 3D: khung nhôm sáng + khay đựng 4 bút màu & bông lau + thanh đèn rọi trên đỉnh! */
function SharedWhiteboard3D({
  strokes,
  classCode,
  onOpenWhiteboard,
  positionOverride,
}: {
  strokes: WhiteboardStroke[];
  classCode: string;
  onOpenWhiteboard: () => void;
  positionOverride?: [number, number, number];
}) {
  const { canvas, texture } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 768;
    c.height = 448;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return { canvas: c, texture: t };
  }, []);

  useEffect(() => () => texture.dispose(), [texture]);

  useEffect(() => {
    drawWhiteboardCanvas(canvas, strokes, classCode);
    texture.needsUpdate = true;
  }, [canvas, classCode, strokes, texture]);

  return (
    <group
      position={
        positionOverride ?? [WHITEBOARD_POS.x, WHITEBOARD_POS.y, WHITEBOARD_POS.z]
      }
      onClick={(e) => {
        e.stopPropagation();
        onOpenWhiteboard();
      }}
    >
      {/* Khung nhôm bạc bo thanh mảnh */}
      <mesh castShadow>
        <boxGeometry args={[4.45, 2.7, 0.14]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.45} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0, 0.08]}>
        <planeGeometry args={[4.16, 2.42]} />
        <meshBasicMaterial map={texture} />
      </mesh>

      {/* Thanh đèn rọi tranh ấm phía trên bảng trắng */}
      <mesh position={[0, 1.52, 0.25]}>
        <boxGeometry args={[2.6, 0.08, 0.14]} />
        <meshStandardMaterial color="#334155" metalness={0.4} roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.47, 0.25]}>
        <boxGeometry args={[2.4, 0.03, 0.08]} />
        <meshStandardMaterial
          color="#FEF3C7"
          emissive="#FDE68A"
          emissiveIntensity={1.1}
        />
      </mesh>

      {/* Khay nhôm đựng 4 bút lông nhiều màu & bông lau bảng */}
      <mesh position={[0, -1.39, 0.18]} castShadow>
        <boxGeometry args={[3.9, 0.08, 0.24]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.45} roughness={0.3} />
      </mesh>
      {[
        { x: -1.1, c: "#E07A5F" },
        { x: -0.65, c: "#2B8A9C" },
        { x: -0.2, c: "#2A9D8F" },
        { x: 0.25, c: "#1E293B" },
      ].map((m, idx) => (
        <mesh
          key={idx}
          position={[m.x, -1.33, 0.2]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.025, 0.025, 0.28, 8]} />
          <meshStandardMaterial color={m.c} />
        </mesh>
      ))}
      {/* Bông lau bảng từ tính */}
      <mesh position={[1.15, -1.31, 0.2]}>
        <boxGeometry args={[0.36, 0.1, 0.14]} />
        <meshStandardMaterial color="#2B8A9C" roughness={0.5} />
      </mesh>
    </group>
  );
}

function FloatingDioramaDeck({
  width,
  depth,
  floorHex,
  floorTexture,
  normalMap,
  roughnessMap,
  floorRoughness = 0.68,
  clearcoat = 0.25,
  accentHex,
  onFloorClick,
}: {
  width: number;
  depth: number;
  floorHex: string;
  floorTexture: THREE.Texture | null;
  normalMap?: THREE.Texture | null;
  roughnessMap?: THREE.Texture | null;
  floorRoughness?: number;
  clearcoat?: number;
  accentHex: string;
  onFloorClick: (point: THREE.Vector3) => void;
}) {
  return (
    <group>
      {/* Đế đảo kiến trúc đá xám ấm & viền đèn hắt tinh tế */}
      <mesh position={[0, -0.45, 0]} receiveShadow>
        <boxGeometry args={[width + 0.6, 0.88, depth + 0.6]} />
        <meshStandardMaterial color="#4B5B66" roughness={0.5} metalness={0.18} />
      </mesh>
      <mesh position={[0, -0.02, 0]}>
        <boxGeometry args={[width + 0.7, 0.08, depth + 0.7]} />
        <meshStandardMaterial
          color={accentHex}
          emissive={accentHex}
          emissiveIntensity={0.42}
        />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.005, 0]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onFloorClick(e.point.clone());
        }}
      >
        <planeGeometry args={[width, depth]} />
        <meshPhysicalMaterial
          color={floorTexture ? "#FFFFFF" : floorHex}
          map={floorTexture ?? undefined}
          normalMap={normalMap ?? undefined}
          roughnessMap={roughnessMap ?? undefined}
          roughness={floorRoughness}
          clearcoat={clearcoat}
          clearcoatRoughness={0.28}
        />
      </mesh>
      {/* Lan can kính cường lực phản chiếu ánh sáng bầu trời IBL 2 bên */}
      <mesh position={[-width / 2 - 0.1, 0.35, 0]}>
        <boxGeometry args={[0.08, 0.65, depth]} />
        <meshPhysicalMaterial
          color="#E2F1F8"
          transparent
          opacity={0.38}
          roughness={0.08}
          metalness={0.15}
          clearcoat={1}
        />
      </mesh>
      <mesh position={[width / 2 + 0.1, 0.35, 0]}>
        <boxGeometry args={[0.08, 0.65, depth]} />
        <meshPhysicalMaterial
          color="#E2F1F8"
          transparent
          opacity={0.38}
          roughness={0.08}
          metalness={0.15}
          clearcoat={1}
        />
      </mesh>
    </group>
  );
}

export interface ClassroomEnvironmentProps {
  zone: RoomZone;
  classCode: string;
  courseCode: string;
  courseName: string;
  trackKey: CourseTrackKey;
  mapTheme: MapThemeId;
  timeOfDay: TimeOfDay;
  roomMode: RoomMode;
  layout: ClassroomLayout;
  onlineCount: number;
  totalCount: number;
  activeGame: MiniGameState | null;
  presenterName: string | null;
  presentedProject: ClassroomProjectItem | null;
  whiteboardStrokes: WhiteboardStroke[];
  soccerBall: SoccerBallState;
  lofiPlaying: boolean;
  shadowsEnabled: boolean;
  graphicsQuality?: GraphicsQuality;
  isUnderwaterView?: boolean;
  arcadeChampionLabel?: string | null;
  openDoors?: Partial<Record<CityDoorId, boolean>>;
  collectedCrystals?: string[];
  shuttlesRef?: MutableRefObject<CityShuttleState[]>;
  npcPositionsRef?: MutableRefObject<{ id: string; x: number; z: number }[]>;
  selfPosRef?: MutableRefObject<{ x: number; y: number; z: number }>;
  grabbableProps?: GrabbablePropEntity[];
  grabbablesRef?: MutableRefObject<GrabbablePropEntity[]>;
  draggingPropIdRef?: MutableRefObject<string | null>;
  onFloorClick: (point: THREE.Vector3) => void;
  onOpenProject: (projectId: string) => void;
  onOpenWhiteboard: () => void;
  onOpenDeskIde: (seatId: string) => void;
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
  onToggleDoor?: (doorId: CityDoorId) => void;
  onTalkNpc?: (npcId: string) => void;
  onTakeBusStop?: (stopId: string) => void;
  onBoardShuttle?: (shuttleId: string) => void;
  onGrabProp?: (propId: string) => void;
  onFinishMouseDragProp?: (propId: string, x: number, y: number, z: number) => void;
  onOpenVenueHub?: (venueId: CityVenueHubId) => void;
  onBoardCraft?: (craftId: CityFleetCraftId) => void;
}

const EMPTY_OPEN_DOORS: Partial<Record<CityDoorId, boolean>> = {};
const EMPTY_CRYSTALS: string[] = [];
const EMPTY_GRABBABLES: GrabbablePropEntity[] = [];
const NOOP = () => {};

export const ClassroomEnvironment = memo(function ClassroomEnvironment({
  zone,
  classCode,
  courseCode,
  courseName,
  trackKey,
  mapTheme,
  timeOfDay,
  roomMode,
  layout,
  onlineCount,
  totalCount,
  activeGame,
  presenterName,
  presentedProject,
  whiteboardStrokes,
  soccerBall,
  lofiPlaying,
  shadowsEnabled,
  graphicsQuality = "balanced",
  isUnderwaterView = false,
  arcadeChampionLabel,
  openDoors = EMPTY_OPEN_DOORS,
  collectedCrystals = EMPTY_CRYSTALS,
  shuttlesRef,
  npcPositionsRef,
  selfPosRef,
  grabbableProps = EMPTY_GRABBABLES,
  grabbablesRef,
  draggingPropIdRef,
  onFloorClick,
  onOpenProject,
  onOpenWhiteboard,
  onOpenDeskIde,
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
  onToggleDoor = NOOP,
  onTalkNpc = NOOP,
  onTakeBusStop = NOOP,
  onBoardShuttle = NOOP,
  onGrabProp = NOOP,
  onFinishMouseDragProp = NOOP,
  onOpenVenueHub = NOOP,
  onBoardCraft = NOOP,
}: ClassroomEnvironmentProps) {
  const fallbackShuttlesRef = useRef<CityShuttleState[]>(createInitialCityShuttles());
  const fallbackNpcPosRef = useRef<{ id: string; x: number; z: number }[]>([]);
  const fallbackSelfPosRef = useRef<{ x: number; y: number; z: number }>({
    x: 0,
    y: 0,
    z: 0,
  });
  const fallbackGrabbablesRef = useRef<GrabbablePropEntity[]>([]);
  const fallbackDraggingPropRef = useRef<string | null>(null);
  const effectiveMapTheme: MapThemeId =
    zone === "arena" ? "space_station" : mapTheme;

  const palette = useMemo(
    () => get3DThemePalette(trackKey, effectiveMapTheme, timeOfDay),
    [effectiveMapTheme, timeOfDay, trackKey]
  );

  const oakFloorTex = useMemo(
    () => createOakFloorTexture("#EAD7BE", "#DFC6A6"),
    []
  );
  useEffect(() => () => oakFloorTex?.dispose(), [oakFloorTex]);

  const { tvCanvas, tvTexture } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 540;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return { tvCanvas: c, tvTexture: t };
  }, []);
  useEffect(() => () => tvTexture.dispose(), [tvTexture]);

  const presentedImageRef = useRef<HTMLImageElement | null>(null);
  useEffect(() => {
    const cover = presentedProject?.image_urls[0] ?? null;
    if (!cover) {
      presentedImageRef.current = null;
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      presentedImageRef.current = img;
      drawMainTvCanvas(tvCanvas, {
        classCode,
        courseCode,
        courseName,
        accentHex: palette.accentHex,
        onlineCount,
        totalCount,
        roomMode,
        activeGame,
        now: Date.now(),
        presenterName,
        presentedProject,
        presentedImage: img,
      });
      tvTexture.needsUpdate = true;
    };
    img.src = cover;
  }, [
    activeGame,
    classCode,
    courseCode,
    courseName,
    onlineCount,
    palette.accentHex,
    presentedProject,
    presenterName,
    roomMode,
    totalCount,
    tvCanvas,
    tvTexture,
  ]);

  useEffect(() => {
    const redraw = () => {
      drawMainTvCanvas(tvCanvas, {
        classCode,
        courseCode,
        courseName,
        accentHex: palette.accentHex,
        onlineCount,
        totalCount,
        roomMode,
        activeGame,
        now: Date.now(),
        presenterName,
        presentedProject,
        presentedImage: presentedImageRef.current,
      });
      tvTexture.needsUpdate = true;
    };
    redraw();
    const timer = window.setInterval(redraw, activeGame ? 500 : 15_000);
    return () => window.clearInterval(timer);
  }, [
    activeGame,
    classCode,
    courseCode,
    courseName,
    onlineCount,
    palette.accentHex,
    presentedProject,
    presenterName,
    roomMode,
    totalCount,
    tvCanvas,
    tvTexture,
  ]);

  const photoBoothTex = useMemo(
    () => createPhotoBoothTexture(classCode, courseName, palette.accentHex),
    [classCode, courseName, palette.accentHex]
  );
  useEffect(() => () => photoBoothTex.dispose(), [photoBoothTex]);

  const width = layout.bounds.maxX - layout.bounds.minX;
  const depth = layout.bounds.maxZ - layout.bounds.minZ;
  const gfxPreset = getGraphicsPresetConfig(graphicsQuality);

  const deckPbr = useMemo(() => {
    if (!gfxPreset.enablePbrMaterials) {
      return {
        map: null,
        normalMap: null,
        roughnessMap: null,
        roughness: 0.65,
      };
    }
    const terrazzo = getPolishedTerrazzoPBR(10, 8);
    return {
      map: terrazzo.map,
      normalMap: terrazzo.normalMap,
      roughnessMap: terrazzo.roughnessMap,
      roughness: 0.35,
    };
  }, [gfxPreset.enablePbrMaterials]);

  const renderInstancedDesks = useCallback(
    (desks: ClassroomLayout["desks"]) => (
      <InstancedDesks
        desks={desks}
        mapTheme={mapTheme}
        castShadow={shadowsEnabled}
        onClickDeskMonitor={onOpenDeskIde}
      />
    ),
    [mapTheme, onOpenDeskIde, shadowsEnabled]
  );

  const renderExpoBooth = useCallback(
    (booth: ExpoBoothSlot) => (
      <ExpoBooth3D
        key={booth.id}
        booth={booth}
        accentHex={palette.accentHex}
        onOpenProject={onOpenProject}
      />
    ),
    [onOpenProject, palette.accentHex]
  );

  const renderWhiteboardAt = useCallback(
    (wx: number, wy: number, wz: number) => (
      <SharedWhiteboard3D
        strokes={whiteboardStrokes}
        classCode={classCode}
        onOpenWhiteboard={onOpenWhiteboard}
        positionOverride={[wx, wy, wz]}
      />
    ),
    [classCode, onOpenWhiteboard, whiteboardStrokes]
  );

  return (
    <group>
      {/* TOÀN CẢNH QUẦN ĐẢO, ĐƯỜNG CHÂN TRỜI ĐÔ THỊ BIỂN VICE & BẦU TRỜI GLSL 360°! */}
      <WorldPanorama3D
        islandWidth={width}
        islandDepth={depth}
        skyTopHex={palette.skyTopHex}
        fogHex={palette.fogHex}
        timeOfDay={timeOfDay}
        graphicsQuality={graphicsQuality}
        isUnderwaterView={isUnderwaterView}
        onOceanClick={zone === "city" ? onFloorClick : undefined}
      />

      {/* Bóng nắng tán xạ mềm PCSS (Percentage-Closer Soft Shadows) khi bật đồ họa Cao HD / Ultra */}
      {shadowsEnabled && gfxPreset.enableSoftShadows && (
        <SoftShadows size={16} samples={10} focus={0.38} />
      )}

      {/* Hệ thống đèn PBR 3 điểm + Bóng đổ bám nhân vật nét gấp 9 lần + Rim Golden Bounce chuẩn điện ảnh */}
      <hemisphereLight args={[palette.skyTopHex, palette.floorHex, 0.86]} />
      <ambientLight
        color={palette.ambientColor}
        intensity={palette.ambientIntensity * 0.45}
      />
      <FollowSunShadowLight3D
        sunPosition={palette.sunPosition}
        sunColor={palette.sunColor}
        sunIntensity={palette.sunIntensity}
        shadowsEnabled={shadowsEnabled}
        shadowMapSize={gfxPreset.shadowMapSize}
        followRadius={gfxPreset.shadowFollowRadius}
        zone={zone}
        selfPosRef={selfPosRef ?? fallbackSelfPosRef}
      />
      <directionalLight
        position={[-16, 12, -14]}
        color={timeOfDay === "sunset" ? "#FFA87D" : "#BAE6FD"}
        intensity={0.58}
      />

      {zone === "city" &&
        !isUnderwaterView &&
        gfxPreset.enableAtmosphericSparkles && (
          <AtmosphericLightMotes3D
            timeOfDay={timeOfDay}
            selfPosRef={selfPosRef ?? fallbackSelfPosRef}
          />
        )}

      {effectiveMapTheme === "space_station" ||
      effectiveMapTheme === "cyber_ocean" ||
      zone === "theater" ||
      timeOfDay === "studio_night" ? (
        <Stars radius={58} depth={26} count={900} factor={2.5} saturation={0.25} fade />
      ) : !gfxPreset.enableGlslSkyAndOcean ? (
        <FloatingClouds3D />
      ) : null}

      {zone === "city" ? (
        <CodeLumaCity3D
          layout={layout}
          mapTheme={mapTheme}
          timeOfDay={timeOfDay}
          shadowsEnabled={shadowsEnabled}
          oakFloorTex={oakFloorTex}
          tvTexture={tvTexture}
          photoBoothTex={photoBoothTex}
          whiteboardStrokes={whiteboardStrokes}
          classCode={classCode}
          lofiPlaying={lofiPlaying}
          soccerBall={soccerBall}
          arcadeChampionLabel={arcadeChampionLabel}
          openDoors={openDoors}
          collectedCrystals={collectedCrystals}
          shuttlesRef={shuttlesRef ?? fallbackShuttlesRef}
          npcPositionsRef={npcPositionsRef ?? fallbackNpcPosRef}
          selfPosRef={selfPosRef ?? fallbackSelfPosRef}
          grabbableProps={grabbableProps}
          grabbablesRef={grabbablesRef ?? fallbackGrabbablesRef}
          draggingPropIdRef={draggingPropIdRef ?? fallbackDraggingPropRef}
          renderInstancedDesks={renderInstancedDesks}
          renderExpoBooth={renderExpoBooth}
          renderWhiteboardAt={renderWhiteboardAt}
          onFloorClick={onFloorClick}
          onVendingDrink={onVendingDrink}
          onBookshelfTip={onBookshelfTip}
          onToggleJukebox={onToggleJukebox}
          onTakeBoba={onTakeBoba}
          onLibraryKiosk={onLibraryKiosk}
          onAiCore={onAiCore}
          onCoffeeBar={onCoffeeBar}
          onPopcornStand={onPopcornStand}
          onKoiPond={onKoiPond}
          onSelectArcadeMachine={onSelectArcadeMachine}
          onOpenHallOfFame={onOpenHallOfFame}
          onFountainWish={onFountainWish}
          onIceCreamCart={onIceCreamCart}
          onPoolBar={onPoolBar}
          onOpenSoccerBoard={onOpenSoccerBoard}
          onToggleDoor={onToggleDoor}
          onTalkNpc={onTalkNpc}
          onTakeBusStop={onTakeBusStop}
          onBoardShuttle={onBoardShuttle}
          onGrabProp={onGrabProp}
          onFinishMouseDragProp={onFinishMouseDragProp}
          onOpenVenueHub={onOpenVenueHub}
          onBoardCraft={onBoardCraft}
        />
      ) : (
        <FloatingDioramaDeck
          width={width}
          depth={depth}
          floorHex={palette.floorHex}
          floorTexture={deckPbr.map}
          normalMap={deckPbr.normalMap}
          roughnessMap={deckPbr.roughnessMap}
          floorRoughness={deckPbr.roughness}
          clearcoat={0}
          accentHex={palette.accentHex}
          onFloorClick={onFloorClick}
        />
      )}

      {/* ===================== ĐẤU TRƯỜNG MINI-GAME SẠCH 100% (ARENA — OCEAN SLATE) ===================== */}
      {zone === "arena" && (
        <group>
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[8.4, 8.75, 48]} />
            <meshBasicMaterial
              color="#38BDF8"
              transparent
              opacity={0.5}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.2, 2.4, 32]} />
            <meshBasicMaterial
              color="#94D2BD"
              transparent
              opacity={0.45}
              side={THREE.DoubleSide}
            />
          </mesh>

          <group position={[0, 3.0, -10.55]}>
            <mesh>
              <boxGeometry args={[10.5, 5.1, 0.24]} />
              <meshStandardMaterial color="#1D3542" roughness={0.3} metalness={0.35} />
            </mesh>
            <mesh position={[0, 0, 0.14]}>
              <planeGeometry args={[10.0, 4.6]} />
              <meshBasicMaterial map={tvTexture} />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
});
