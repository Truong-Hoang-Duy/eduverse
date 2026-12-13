"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  type MutableRefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import * as THREE from "three";

import type { ArcadeMachineId } from "@/lib/classroom3d/arcade-machines";
import { classroomAudio } from "@/lib/classroom3d/audio";
import {
  stepGrabbableProps,
  type GrabbablePropEntity,
  type GrabbablePropKind,
} from "@/lib/classroom3d/city-grabbables";
import {
  evaluateMultiFloorElevation,
  getElevatedBuildingCollidersForY,
  planSmartClickWaypoints,
  type BuildingElevatorDef,
} from "@/lib/classroom3d/city-buildings";
import {
  CITY_FLEET_BY_ID,
  SEA_VOYAGE_BUOYS,
  computeCraftElevationY,
  isPositionAtSea,
  resolveMultiDomainMovement,
  type CityFleetCraftId,
} from "@/lib/classroom3d/city-fleet";
import {
  GRAND_PRIX_TRACKS,
  canCatchFlyingProp,
  computePassengerWorldPosition,
  detectBasketballHoopSwish,
  getCraftPassengerCapacity,
  type GrandPrixRaceState,
  type GrandPrixTrackId,
} from "@/lib/classroom3d/city-multiplayer-plus";
import {
  FLYCAM_TOUR_DURATION_MS,
  JAM_INSTRUMENTS,
  JAM_STAGE_CENTER,
  sampleFlycamTourPose,
  type JamInstrumentId,
} from "@/lib/classroom3d/jam-flycam-director";
import {
  detectGlassBridgeStep,
  type CityBugHuntState,
  type CityBugMonster,
  type CodedDroneShow,
} from "@/lib/classroom3d/pedagogy-upgrades";
import {
  ROAMING_STREET_VENDORS,
  computeRoamingVendorTransformAtTime,
  type CityFoodStallDef,
  type RoamingStreetVendorDef,
} from "@/lib/classroom3d/city-street-food";
import {
  UNDERWATER_MEGAFAUNA,
  UNDERWATER_RELICS,
  VIETNAM_SEA_ARCHIPELAGOS,
  evaluateOceanSurfaceAndShore,
  isPlayerInOceanWater,
  stepDivingOxygen,
  type UnderwaterMegafaunaDef,
  type UnderwaterRelicDef,
  type VietnamArchipelagoDef,
} from "@/lib/classroom3d/ocean-diving";
import {
  CITY_FISHING_PIERS,
  SECRET_OFFSHORE_ISLANDS,
  hasNearbyFriendPet,
  type SecretOffshoreIslandDef,
} from "@/lib/classroom3d/world-life-upgrades";
import {
  CITY_KNOWLEDGE_CRYSTALS,
  createInitialCityShuttles,
  getActiveDoorColliders,
  getShuttleColliders,
  resolveShuttleAndNpcBodyPush,
  stepCityShuttles,
  type CityDoorId,
  type CityShuttleState,
} from "@/lib/classroom3d/city-life";
import { getGraphicsPresetConfig } from "@/lib/classroom3d/graphics-preset";
import {
  CITY_LANDMARKS,
  CITY_POOL_WATER_BOUNDS,
  PHOTO_BOOTH_CENTER,
  type ClassroomLayout,
  depenetrateCircleFromColliders,
  findActiveJumpPad,
  findNearestInteractable,
  getActiveSoccerBounds,
  isInsideSwimmingPool,
  isOnSpeedBoostStrip,
  resolveCollision,
} from "@/lib/classroom3d/layout";
import {
  CTF_BASE_POS,
  TEAM_META,
  applyPowerKickToBall,
  createSparkProjectile,
  findPaintableTurfTileIds,
  findTouchedGem,
  isHitByBossLaser,
  isMovingDuringRedLight,
  isPlayerOnLavaTile,
  stepSoccerBall,
  stepSparkProjectiles,
} from "@/lib/classroom3d/minigames";
import {
  type FlagActionPacket,
  type MovePacket,
  WaypointSyncController,
  interpolateRemotePlayer,
  shortestAngleDelta,
} from "@/lib/classroom3d/transport";
import type {
  CameraMode,
  CityVenueHubId,
  ClassroomProjectItem,
  ClassroomRoomData,
  GemEntity,
  GraphicsQuality,
  InteractableHint,
  PlayerState,
  RoomState,
  RoomZone,
  SoccerBallState,
  SparkProjectile,
  TeamSide,
  WhiteboardStroke,
} from "@/lib/classroom3d/types";

import { ClassroomAvatar } from "./avatar-3d";
import { CinematicPostFX3D } from "./cinematic-postfx-3d";
import { CityBuildingsAndRealism3D } from "./city-buildings-3d";
import { CityGrandPrix3D } from "./city-grand-prix-3d";
import { CityJamStage3D } from "./city-jam-stage-3d";
import { CityPedagogy3D } from "./city-pedagogy-3d";
import { CityStreetFood3D } from "./city-street-food-3d";
import { CityWorldLife3D } from "./city-world-life-3d";
import { ClassroomEnvironment } from "./classroom-environment";
import { MiniGameObjects3D } from "./minigame-objects-3d";
import {
  type ActiveFishingCastVisual,
  OceanFishingCast3D,
} from "./ocean-fishing-cast-3d";
import { OceanUnderwater3D } from "./ocean-underwater-3d";
import { liveLabelFocusTarget } from "./sprite-label-3d";
import { VietnamArchipelagos3D } from "./vietnam-archipelagos-3d";

export interface SceneCommandApi {
  teleportSelf: (
    x: number,
    z: number,
    yaw?: number,
    seatId?: string | null,
    nextZone?: RoomZone,
    targetY?: number
  ) => void;
  walkToPoint: (x: number, z: number) => void;
  /** Xoay góc nhìn Isometric chuẩn đúng 90° (4 hướng Bắc · Đông · Nam · Tây), trả về chỉ số góc 0..3. */
  rotateCamera90: (dir: 1 | -1) => number;
  resetCameraView: () => void;
  sitAtNearestOrSeat: (seatId?: string) => void;
  standUp: () => void;
  fireSpark: () => void;
  triggerDash: () => void;
  activateNitroBoost: (durationMs?: number) => void;
  captureSnapshotPng: () => string | null;
  startFlycamTour: (callbacks: {
    onProgress: (pct: number, caption: string) => void;
    onFinished: (videoBlobUrl: string | null) => void;
  }) => void;
}

interface ClassroomWorldInnerProps {
  roomData: ClassroomRoomData;
  zone: RoomZone;
  layout: ClassroomLayout;
  roomState: RoomState;
  cameraMode?: CameraMode;
  graphicsQuality: GraphicsQuality;
  tvMode: boolean;
  expandedMapOpen?: boolean;
  isDriving?: boolean;
  isDiving?: boolean;
  seaScooterOn?: boolean;
  vehicleId?: CityFleetCraftId;
  openDoors?: Partial<Record<CityDoorId, boolean>>;
  collectedCrystals?: string[];
  grabbableProps?: GrabbablePropEntity[];
  grabbablesRef?: MutableRefObject<GrabbablePropEntity[]>;
  propThrowersRef?: MutableRefObject<
    Record<
      string,
      { userId: string; fullName: string; originX: number; originZ: number }
    >
  >;
  heldPropKind?: GrabbablePropKind | null;
  fishingRodTier?: number | null;
  activeFishingCast?: ActiveFishingCastVisual | null;
  onOpenHarborTackleShop?: () => void;
  passengerOfUserId?: string | null;
  passengerSeatIndex?: number;
  petEvolutionTier?: 1 | 2 | 3;
  hasStarlightWish?: boolean;
  grandPrixRace?: GrandPrixRaceState | null;
  droneShows?: CodedDroneShow[];
  bugHunt?: CityBugHuntState | null;
  claimedIslandIds?: string[];
  visitedArchipelagoIds?: string[];
  collectedRelicIds?: string[];
  scannedMegafaunaIds?: string[];
  jamPulses?: Partial<Record<JamInstrumentId, number>>;
  throwAimMode?: boolean;
  inputBlocked: boolean;
  focusUserId: string | null;
  selfPlayerRef: MutableRefObject<PlayerState>;
  remotePlayersRef: MutableRefObject<Record<string, PlayerState>>;
  remoteTargetsRef: MutableRefObject<Record<string, MovePacket>>;
  soccerBallRef: MutableRefObject<SoccerBallState>;
  sparksRef: MutableRefObject<SparkProjectile[]>;
  whiteboardStrokes: WhiteboardStroke[];
  lofiPlaying: boolean;
  arcadeChampionLabel?: string | null;
  commandApiRef: MutableRefObject<SceneCommandApi | null>;
  onEmitMove: (packet: MovePacket) => void;
  onEmitBall: (ball: SoccerBallState) => void;
  onEmitSpark: (spark: SparkProjectile) => void;
  onBossHit: (damage: number, orbId: string | null) => void;
  onClaimGem: (gem: GemEntity, comboMultiplier: number) => void;
  onLavaEliminated: (round: number) => void;
  onTurfPaint: (tileIds: string[], team: TeamSide) => void;
  onFlagAction: (packet: FlagActionPacket) => void;
  onSparkHitPlayer: (attackerName: string) => void;
  onLaserHit: () => void;
  onTurboActivated: () => void;
  onNearestInteractable: (hint: InteractableHint | null) => void;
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
  onThrowHeldPropToPoint?: (targetX: number, targetZ: number) => void;
  onOpenVenueHub?: (venueId: CityVenueHubId) => void;
  onBoardCraft?: (craftId: CityFleetCraftId) => void;
  onDiscoverSeaBuoy?: (buoyId: string, buoyLabel: string) => void;
  onCollectCrystal?: (crystalId: string) => void;
  onSwimmingStarted?: () => void;
  onCityEntitiesTick?: (payload: {
    shuttles: CityShuttleState[];
    npcs: { id: string; x: number; z: number }[];
  }) => void;
  onCodeFreezeCaught: () => void;
  onCodeFreezeFinish: () => void;
  onGoalScored: (kickerName: string) => void;
  onPlayerPositionsTick: (players: PlayerState[]) => void;
  onSelectPlayer: (userId: string) => void;
  onHopOffPassenger?: () => void;
  onCatchFlyingProp?: (
    propId: string,
    kind: GrabbablePropKind,
    throwerId: string,
    throwerName: string
  ) => void;
  onStreetBasketballScored?: (hoopId: string, distanceMeters: number) => void;
  onGrandPrixGateInteract?: (trackId: GrandPrixTrackId) => void;
  onGrandPrixFramePos?: (x: number, z: number) => void;
  onCatchBugMonster?: (bug: CityBugMonster) => void;
  onOpenFishing?: () => void;
  onClaimSecretIsland?: (island: SecretOffshoreIslandDef) => void;
  onSelectJamInstrument?: (instrument: JamInstrumentId) => void;
  onGlassBridgeStep?: (
    rowIndex: number,
    side: "left" | "right",
    reachedGoal: boolean
  ) => void;
  onServerSparkCool?: (rackId: string) => void;
  onOceanDiveStatusTick?: (payload: {
    atSeaWater: boolean;
    depthMeters: number;
    oxygenPct: number;
    oxygenRefilled: boolean;
    oxygenDepleted: boolean;
    x: number;
    z: number;
  }) => void;
  onAutoExitDiveToLand?: () => void;
  onCollectUnderwaterRelic?: (relic: UnderwaterRelicDef) => void;
  onScanUnderwaterMegafauna?: (mega: UnderwaterMegafaunaDef) => void;
  onVisitVietnamArchipelago?: (arch: VietnamArchipelagoDef) => void;
  onOpenFoodStallMenu?: (stall: CityFoodStallDef) => void;
  onOpenRoamingVendorMenu?: (vendor: RoamingStreetVendorDef) => void;
  onOpenElevator?: (elevatorId: BuildingElevatorDef["id"]) => void;
  onOpenIndoorStore?: (storeId: string) => void;
  onSceneReady?: () => void;
}

function ClassroomWorldInner({
  roomData,
  zone,
  layout,
  roomState,
  graphicsQuality,
  tvMode,
  expandedMapOpen = false,
  isDriving = false,
  isDiving = false,
  seaScooterOn = false,
  vehicleId = "convertible",
  openDoors = {},
  collectedCrystals = [],
  grabbableProps = [],
  grabbablesRef,
  propThrowersRef,
  heldPropKind = null,
  fishingRodTier = null,
  activeFishingCast = null,
  onOpenHarborTackleShop,
  passengerOfUserId = null,
  passengerSeatIndex = 0,
  petEvolutionTier = 1,
  hasStarlightWish = false,
  grandPrixRace = null,
  droneShows = [],
  bugHunt = null,
  claimedIslandIds = [],
  visitedArchipelagoIds = [],
  collectedRelicIds = [],
  scannedMegafaunaIds = [],
  jamPulses = {},
  throwAimMode = false,
  inputBlocked,
  focusUserId,
  selfPlayerRef,
  remotePlayersRef,
  remoteTargetsRef,
  soccerBallRef,
  sparksRef,
  whiteboardStrokes,
  lofiPlaying,
  arcadeChampionLabel,
  commandApiRef,
  onEmitMove,
  onEmitBall,
  onEmitSpark,
  onBossHit,
  onClaimGem,
  onLavaEliminated,
  onTurfPaint,
  onFlagAction,
  onSparkHitPlayer,
  onLaserHit,
  onTurboActivated,
  onNearestInteractable,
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
  onToggleDoor,
  onTalkNpc,
  onTakeBusStop,
  onBoardShuttle,
  onGrabProp,
  onFinishMouseDragProp,
  onThrowHeldPropToPoint,
  onOpenVenueHub,
  onBoardCraft,
  onDiscoverSeaBuoy,
  onCollectCrystal,
  onSwimmingStarted,
  onCityEntitiesTick,
  onCodeFreezeCaught,
  onCodeFreezeFinish,
  onGoalScored,
  onPlayerPositionsTick,
  onSelectPlayer,
  onHopOffPassenger,
  onCatchFlyingProp,
  onStreetBasketballScored,
  onGrandPrixGateInteract,
  onGrandPrixFramePos,
  onCatchBugMonster,
  onOpenFishing,
  onClaimSecretIsland,
  onSelectJamInstrument,
  onGlassBridgeStep,
  onServerSparkCool,
  onOceanDiveStatusTick,
  onAutoExitDiveToLand,
  onCollectUnderwaterRelic,
  onScanUnderwaterMegafauna,
  onVisitVietnamArchipelago,
  onOpenFoodStallMenu,
  onOpenRoamingVendorMenu,
  onOpenElevator,
  onOpenIndoorStore,
}: ClassroomWorldInnerProps) {
  const { camera, gl, scene } = useThree();
  const followYRef = useRef(0.8);
  const oxygenPctRef = useRef(100);
  const diveStatusTimerRef = useRef(0);
  const autoSurfaceNotifiedRef = useRef(false);
  const liveMegafaunaRef = useRef<
    Record<string, { x: number; y: number; z: number }>
  >({});
  const flycamRef = useRef<{
    startedAt: number;
    recorder: MediaRecorder | null;
    chunks: BlobPart[];
    lastPct: number;
    onProgress: (pct: number, caption: string) => void;
    onFinished: (videoBlobUrl: string | null) => void;
  } | null>(null);
  const glassStepCooldownRef = useRef(0);
  const hoopScoreCooldownRef = useRef(0);
  const keysRef = useRef<Set<string>>(new Set());
  const syncRef = useRef(new WaypointSyncController(300));

  // Góc nhìn Isometric khóa chuẩn (kiểu Play Together / Animal Crossing):
  // - Chuột trái 100% dành riêng cho Click-to-Move & Cầm/Kéo đồ vật (0 lag xoay camera tự do)
  // - Chỉ xoay theo 4 góc 90° sắc nét (0, π/2, π, 3π/2) + Cuộn chuột Zoom xa/gần mượt mà
  const ISO_FIXED_PITCH = 0.76;
  const isoStepIndexRef = useRef(0);
  const targetIsoYawRef = useRef(0);
  const isoYawRef = useRef(0);
  const zoomFactorRef = useRef(1.0);
  const smoothZoomRef = useRef(1.0);
  const followPosRef = useRef<{ x: number; z: number }>({
    x: selfPlayerRef.current.x,
    z: selfPlayerRef.current.z,
  });
  const lastRightClickAtRef = useRef(0);
  const pointerDownPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pointerPressedRef = useRef(false);
  const dragDistanceRef = useRef(0);

  // Trạng thái Vật lý Xe Điện Tự Hành, Người đi bộ NPC & Kéo thả Đồ vật 3D
  const shuttlesRef = useRef<CityShuttleState[]>(createInitialCityShuttles());
  const npcPositionsRef = useRef<{ id: string; x: number; z: number }[]>([]);
  const selfPosRef = useRef<{ x: number; y: number; z: number }>({
    x: selfPlayerRef.current.x,
    y: selfPlayerRef.current.y,
    z: selfPlayerRef.current.z,
  });
  const localGrabbablesFallbackRef = useRef<GrabbablePropEntity[]>([]);
  const activeGrabbablesRef = grabbablesRef ?? localGrabbablesFallbackRef;
  const draggingPropIdRef = useRef<string | null>(null);
  const shuttleHornCooldownRef = useRef(0);
  const cityEntitiesSyncTimerRef = useRef(0);

  // Game Feel Physics: Gia tốc mượt, Double Jump, Coyote Time, Dash lướt nhanh!
  const curVelRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const verticalVelRef = useRef(0);
  const jumpsUsedRef = useRef(0);
  const lastGroundedAtRef = useRef(0);
  const dashUntilRef = useRef(0);
  const dashCooldownRef = useRef(0);
  const dashDirRef = useRef<{ x: number; z: number }>({ x: 0, z: -1 });

  const stepSoundCooldownRef = useRef(0);
  const hintTimerRef = useRef(0);
  const uiSyncTimerRef = useRef(0);
  const minimapSyncTimerRef = useRef(0);
  const lastPlayersSigRef = useRef("");
  const lastBallSigRef = useRef("");
  const lastHintSigRef = useRef("");
  const lastMinimapCoordsRef = useRef<Record<string, { x: number; z: number }>>({});
  const hadSparksRef = useRef(false);
  const clickTargetRef = useRef<{ x: number; z: number } | null>(null);
  const waypointQueueRef = useRef<{ x: number; z: number }[]>([]);
  const wallBlockedTimerRef = useRef(0);
  const openDoorsLatestRef = useRef(openDoors);
  openDoorsLatestRef.current = openDoors;
  const drivingLatestRef = useRef({ isDriving, vehicleId });
  drivingLatestRef.current = { isDriving, vehicleId };
  const ballBroadcastCooldownRef = useRef(0);
  const redLightGraceRef = useRef(0);
  const turboUntilRef = useRef(0);
  const magnetUntilRef = useRef(0);
  const jumpPadCooldownRef = useRef(0);
  const laserHitCooldownRef = useRef(0);
  const sparkCooldownRef = useRef(0);
  const turfPaintCooldownRef = useRef(0);
  const flagCooldownRef = useRef(0);
  const comboCountRef = useRef(0);
  const lastGemAtRef = useRef(0);
  const claimedCrystalsRef = useRef<Set<string>>(new Set());
  const discoveredBuoysRef = useRef<Set<string>>(new Set());
  const swamOnceRef = useRef(false);

  const [renderPlayers, setRenderPlayers] = useState<PlayerState[]>(() => [
    selfPlayerRef.current,
  ]);
  const [renderBall, setRenderBall] = useState<SoccerBallState>(
    () => soccerBallRef.current
  );
  const [renderSparks, setRenderSparks] = useState<SparkProjectile[]>([]);
  const [clickTarget, setClickTarget] = useState<{ x: number; z: number } | null>(
    null
  );

  // Xóa điểm click cũ khi chuyển sang khu vực khác
  useEffect(() => {
    clickTargetRef.current = null;
    setClickTarget(null);
    curVelRef.current = { x: 0, z: 0 };
  }, [zone]);

  useEffect(() => {
    if (
      roomState.activeGame?.kind === "code_freeze" &&
      roomState.activeGame.status === "red"
    ) {
      redLightGraceRef.current = Date.now() + 550;
    }
  }, [roomState.activeGame]);

  const fireSparkNow = useCallback(() => {
    if (inputBlocked) return;
    const self = selfPlayerRef.current;
    const now = Date.now();
    if (now < sparkCooldownRef.current) return;
    const lockedToDesk =
      self.role === "student" &&
      (roomState.mode === "focus_code" ||
        (roomState.mode === "demo_day" &&
          roomState.presenterUserId !== self.userId));
    if (lockedToDesk) return;

    sparkCooldownRef.current = now + 420;
    const activeTeam: TeamSide | null =
      roomState.activeGame?.kind === "turf_war" ||
      roomState.activeGame?.kind === "capture_flag"
        ? roomState.activeGame.teamByUser[self.userId] ?? "blue"
        : null;
    const sparkColor = activeTeam
      ? TEAM_META[activeTeam].hex
      : self.avatar.shirtColor || "#6D5BFF";
    const spark = createSparkProjectile(
      self.userId,
      self.fullName,
      self,
      sparkColor,
      now
    );
    sparksRef.current = [...sparksRef.current.slice(-24), spark];
    classroomAudio.play("spark_throw");
    onEmitSpark(spark);

    // Trên Thành phố, Sân Bóng Đá 3-5-7 hoặc Sân chơi: bấm [F] cạnh bóng tung Cú Sút Xa Sấm Sét!
    if (zone === "city" || zone === "soccer_field" || zone === "playground") {
      const powerKick = applyPowerKickToBall(soccerBallRef.current, self);
      if (powerKick.didKick) {
        soccerBallRef.current = powerKick.ball;
        classroomAudio.play("kick");
        onEmitBall(powerKick.ball);
      }
    }

    // Trong game Tô Màu Lãnh Thổ: bấm F phóng Bom Sơn tô 3 ô ngay phía trước!
    if (
      zone === "arena" &&
      roomState.activeGame?.kind === "turf_war" &&
      roomState.activeGame.status === "active" &&
      activeTeam
    ) {
      const splashX = self.x + Math.sin(self.yaw) * 3.0;
      const splashZ = self.z + Math.cos(self.yaw) * 3.0;
      const hitIds = findPaintableTurfTileIds(
        splashX,
        splashZ,
        activeTeam,
        roomState.activeGame.tiles,
        2.6
      ).slice(0, 3);
      if (hitIds.length > 0) {
        onTurfPaint(hitIds, activeTeam);
      }
    }
  }, [
    inputBlocked,
    onEmitBall,
    onEmitSpark,
    onTurfPaint,
    roomState.activeGame,
    roomState.mode,
    roomState.presenterUserId,
    selfPlayerRef,
    soccerBallRef,
    sparksRef,
    zone,
  ]);

  const triggerDashNow = useCallback(() => {
    if (inputBlocked) return;
    const self = selfPlayerRef.current;
    const now = Date.now();
    if (now < dashCooldownRef.current) return;
    const lockedToDesk =
      self.role === "student" &&
      (roomState.mode === "focus_code" ||
        (roomState.mode === "demo_day" &&
          roomState.presenterUserId !== self.userId));
    if (lockedToDesk) return;

    if (self.seatedAt) {
      self.seatedAt = null;
      self.y =
        zone === "city"
          ? evaluateMultiFloorElevation(self.x, self.z, self.y).floorY
          : 0;
    }
    dashDirRef.current = {
      x: Math.sin(self.yaw),
      z: Math.cos(self.yaw),
    };
    dashUntilRef.current = now + 210;
    dashCooldownRef.current = now + 1150;
    self.isDashing = true;
    classroomAudio.play("turbo");
  }, [
    inputBlocked,
    roomState.mode,
    roomState.presenterUserId,
    selfPlayerRef,
    zone,
  ]);

  // Bàn phím: WASD/Mũi tên, Space×2 Nhảy đôi (có Coyote Time), Shift Lướt Dash, F Tia Luma
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (inputBlocked) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      const code = e.code;
      const isRepeat = e.repeat;
      keysRef.current.add(code);

      if (code === "KeyF" && !isRepeat) {
        e.preventDefault();
        fireSparkNow();
        return;
      }
      if ((code === "ShiftLeft" || code === "ShiftRight") && !isRepeat) {
        triggerDashNow();
        return;
      }
      if (code === "Space" && !isRepeat) {
        e.preventDefault();
        const self = selfPlayerRef.current;
        const lockedToDesk =
          self.role === "student" &&
          (roomState.mode === "focus_code" ||
            (roomState.mode === "demo_day" &&
              roomState.presenterUserId !== self.userId));
        if (lockedToDesk) return;

        if (self.seatedAt) {
          self.seatedAt = null;
          self.y =
            zone === "city"
              ? evaluateMultiFloorElevation(self.x, self.z, self.y).floorY
              : 0;
        }
        const now = Date.now();
        const canFirstJump =
          self.y <= 0.06 || now - lastGroundedAtRef.current <= 120;

        if (canFirstJump) {
          verticalVelRef.current = 8.4;
          jumpsUsedRef.current = 1;
          self.isJumping = true;
          classroomAudio.play("jump");
        } else if (jumpsUsedRef.current < 2) {
          // Double Jump trên không cực sướng!
          verticalVelRef.current = 8.0;
          jumpsUsedRef.current = 2;
          self.isJumping = true;
          classroomAudio.play("jump_pad");
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [
    fireSparkNow,
    inputBlocked,
    roomState.mode,
    roomState.presenterUserId,
    selfPlayerRef,
    triggerDashNow,
    zone,
  ]);

  // Điều khiển Chuột tối ưu 60 FPS kiểu Play Together:
  // - Chuột trái chỉ dùng để Click di chuyển & Cầm/Kéo thả đồ vật 3D (không xoay camera gây giật lag)
  // - Cuộn chuột (Wheel) để Zoom xa/gần mượt mà; Nháy đúp chuột phải để Reset góc nhìn chuẩn
  useEffect(() => {
    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      if (draggingPropIdRef.current) return;
      pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
      pointerPressedRef.current = true;
      dragDistanceRef.current = 0;

      if (e.button === 2) {
        const now = Date.now();
        if (now - lastRightClickAtRef.current < 320) {
          isoStepIndexRef.current = 0;
          targetIsoYawRef.current = 0;
          zoomFactorRef.current = 1.0;
          lastRightClickAtRef.current = 0;
          return;
        }
        lastRightClickAtRef.current = now;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointerPressedRef.current || draggingPropIdRef.current) return;
      dragDistanceRef.current = Math.hypot(
        e.clientX - pointerDownPosRef.current.x,
        e.clientY - pointerDownPosRef.current.y
      );
    };

    const onPointerUp = () => {
      pointerPressedRef.current = false;
    };
    const onWheel = (e: WheelEvent) => {
      zoomFactorRef.current = Math.max(
        0.55,
        Math.min(1.6, zoomFactorRef.current + e.deltaY * 0.0008)
      );
    };
    const onContext = (e: MouseEvent) => e.preventDefault();

    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    dom.addEventListener("wheel", onWheel, { passive: true });
    dom.addEventListener("contextmenu", onContext);
    return () => {
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      dom.removeEventListener("wheel", onWheel);
      dom.removeEventListener("contextmenu", onContext);
    };
  }, [gl]);

  // API điều khiển tức thì cho HUD & chuyển phòng
  useEffect(() => {
    commandApiRef.current = {
      teleportSelf: (x, z, yaw, seatId = null, nextZone, targetY = 0) => {
        const self = selfPlayerRef.current;
        if (nextZone) self.zone = nextZone;
        self.x = x;
        self.z = z;
        self.y = targetY;
        verticalVelRef.current = 0;
        followYRef.current = targetY > 0.1 ? targetY + 0.85 : 0.8;
        if (typeof yaw === "number") self.yaw = yaw;
        self.targetX = null;
        self.targetZ = null;
        self.vx = 0;
        self.vz = 0;
        curVelRef.current = { x: 0, z: 0 };
        followPosRef.current = { x, z };
        self.seatedAt = seatId;
        self.isJumping = false;
        self.isDashing = false;
        jumpsUsedRef.current = 0;
        waypointQueueRef.current = [];
        wallBlockedTimerRef.current = 0;
        clickTargetRef.current = null;
        setClickTarget(null);
        syncRef.current.reset();
        onEmitMove({
          userId: self.userId,
          zone: self.zone,
          x: self.x,
          y: self.y,
          z: self.z,
          yaw: self.yaw,
          targetX: null,
          targetZ: null,
          vx: 0,
          vz: 0,
          isRunning: false,
          isJumping: false,
          isDashing: false,
          seatedAt: self.seatedAt,
          ts: Date.now(),
        });
      },
      walkToPoint: (x, z) => {
        const self = selfPlayerRef.current;
        self.seatedAt = null;
        const drv = drivingLatestRef.current;
        const flyingAir =
          drv.isDriving && CITY_FLEET_BY_ID[drv.vehicleId]?.domain === "air";
        const planned =
          self.zone === "city" && !flyingAir
            ? planSmartClickWaypoints({
                startX: self.x,
                startY: self.y,
                startZ: self.z,
                targetX: x,
                targetZ: z,
                openDoors: openDoorsLatestRef.current,
              })
            : [{ x, z }];
        waypointQueueRef.current = planned;
        wallBlockedTimerRef.current = 0;
        const firstWp = planned[0] ?? { x, z };
        const finalWp = planned[planned.length - 1] ?? { x, z };
        self.targetX = firstWp.x;
        self.targetZ = firstWp.z;
        clickTargetRef.current = finalWp;
        setClickTarget(finalWp);
      },
      rotateCamera90: (dir) => {
        const nextIdx = (isoStepIndexRef.current + dir + 4) % 4;
        isoStepIndexRef.current = nextIdx;
        targetIsoYawRef.current = nextIdx * (Math.PI / 2);
        return nextIdx;
      },
      resetCameraView: () => {
        isoStepIndexRef.current = 0;
        targetIsoYawRef.current = 0;
        zoomFactorRef.current = 1.0;
      },
      sitAtNearestOrSeat: (seatId) => {
        const self = selfPlayerRef.current;
        const targetSeat = seatId
          ? layout.seats.find((s) => s.id === seatId)
          : layout.seats.reduce<ClassroomLayout["seats"][number] | null>(
              (best, seat) => {
                const d = Math.hypot(self.x - seat.x, self.z - seat.z);
                if (d > 3) return best;
                if (!best) return seat;
                return d < Math.hypot(self.x - best.x, self.z - best.z)
                  ? seat
                  : best;
              },
              null
            );
        if (!targetSeat) return;
        self.x = targetSeat.x;
        self.y = targetSeat.y;
        self.z = targetSeat.z;
        self.yaw = targetSeat.yaw;
        self.seatedAt = targetSeat.id;
        self.targetX = null;
        self.targetZ = null;
        waypointQueueRef.current = [];
        wallBlockedTimerRef.current = 0;
        curVelRef.current = { x: 0, z: 0 };
        clickTargetRef.current = null;
        setClickTarget(null);
      },
      standUp: () => {
        const self = selfPlayerRef.current;
        self.seatedAt = null;
        self.y =
          self.zone === "city"
            ? evaluateMultiFloorElevation(self.x, self.z, self.y).floorY
            : 0;
      },
      fireSpark: fireSparkNow,
      triggerDash: triggerDashNow,
      activateNitroBoost: (durationMs = 3600) => {
        turboUntilRef.current = Date.now() + durationMs;
        classroomAudio.play("turbo");
      },
      captureSnapshotPng: () => {
        try {
          gl.render(scene, camera);
          return gl.domElement.toDataURL("image/png");
        } catch {
          return null;
        }
      },
      startFlycamTour: ({ onProgress, onFinished }) => {
        if (flycamRef.current) return;
        let recorder: MediaRecorder | null = null;
        const chunks: BlobPart[] = [];
        try {
          const canvasEl = gl.domElement as HTMLCanvasElement & {
            captureStream?: (fps?: number) => MediaStream;
          };
          if (
            typeof MediaRecorder !== "undefined" &&
            typeof canvasEl.captureStream === "function"
          ) {
            const stream = canvasEl.captureStream(30);
            const mimeCandidates = [
              "video/webm;codecs=vp9",
              "video/webm;codecs=vp8",
              "video/webm",
            ];
            const chosenMime =
              mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ??
              "";
            recorder = chosenMime
              ? new MediaRecorder(stream, {
                  mimeType: chosenMime,
                  videoBitsPerSecond: 3_500_000,
                })
              : new MediaRecorder(stream);
            recorder.ondataavailable = (ev) => {
              if (ev.data && ev.data.size > 0) chunks.push(ev.data);
            };
            recorder.onstop = () => {
              if (chunks.length > 0) {
                const blob = new Blob(chunks, {
                  type: recorder?.mimeType || "video/webm",
                });
                onFinished(URL.createObjectURL(blob));
              } else {
                onFinished(null);
              }
            };
            recorder.start(250);
          }
        } catch {
          recorder = null;
        }

        flycamRef.current = {
          startedAt: Date.now(),
          recorder,
          chunks,
          lastPct: -1,
          onProgress,
          onFinished,
        };
      },
    };
  }, [
    camera,
    commandApiRef,
    fireSparkNow,
    gl,
    layout.seats,
    onEmitMove,
    scene,
    selfPlayerRef,
    triggerDashNow,
    zone,
  ]);

  const handleFloorClick = useCallback(
    (point: THREE.Vector3) => {
      if (inputBlocked) return;
      if (dragDistanceRef.current > 10 || draggingPropIdRef.current) return;

      // Đang cầm đồ vật trên tay & bật chế độ Ngắm ném chuột (hoặc giữ phím Shift + Click): ném parabol tới đúng điểm click!
      const holdingShift =
        keysRef.current.has("ShiftLeft") || keysRef.current.has("ShiftRight");
      if (
        heldPropKind &&
        (throwAimMode || holdingShift) &&
        onThrowHeldPropToPoint
      ) {
        onThrowHeldPropToPoint(point.x, point.z);
        return;
      }

      const self = selfPlayerRef.current;
      const lockedToDesk =
        self.role === "student" &&
        (roomState.mode === "focus_code" ||
          (roomState.mode === "demo_day" &&
            roomState.presenterUserId !== self.userId));
      if (lockedToDesk) return;

      self.seatedAt = null;
      self.y =
        zone === "city"
          ? evaluateMultiFloorElevation(self.x, self.z, self.y).floorY
          : 0;
      const flyingAir =
        isDriving && CITY_FLEET_BY_ID[vehicleId]?.domain === "air";
      const planned =
        zone === "city" && !flyingAir
          ? planSmartClickWaypoints({
              startX: self.x,
              startY: self.y,
              startZ: self.z,
              targetX: point.x,
              targetZ: point.z,
              openDoors: openDoorsLatestRef.current,
            })
          : [{ x: point.x, z: point.z }];
      waypointQueueRef.current = planned;
      wallBlockedTimerRef.current = 0;
      const firstWp = planned[0] ?? { x: point.x, z: point.z };
      const finalWp = planned[planned.length - 1] ?? {
        x: point.x,
        z: point.z,
      };
      self.targetX = firstWp.x;
      self.targetZ = firstWp.z;
      clickTargetRef.current = finalWp;
      setClickTarget(finalWp);
    },
    [
      heldPropKind,
      inputBlocked,
      isDriving,
      onThrowHeldPropToPoint,
      roomState.mode,
      roomState.presenterUserId,
      selfPlayerRef,
      throwAimMode,
      vehicleId,
      zone,
    ]
  );

  // Vòng lặp Game 60 FPS
  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const now = Date.now();
    const self = selfPlayerRef.current;
    self.zone = zone;

    const lockedToDesk =
      self.role === "student" &&
      (roomState.mode === "focus_code" ||
        (roomState.mode === "demo_day" &&
          roomState.presenterUserId !== self.userId));

    const prevX = self.x;
    const prevZ = self.z;

    // Kiểm tra Sàn Tăng Tốc Turbo (chỉ có ở playground & arena)
    if (
      !lockedToDesk &&
      isOnSpeedBoostStrip(self.x, self.z, zone) &&
      now > turboUntilRef.current - 500
    ) {
      if (now > turboUntilRef.current) {
        classroomAudio.play("turbo");
        onTurboActivated();
      }
      turboUntilRef.current = now + 2600;
    }

    const isTurbo = now < turboUntilRef.current;
    const isDashing = now < dashUntilRef.current;
    self.isDashing = isDashing;

    // 1) Tính vector vận tốc mục tiêu (WASD hoặc Click-to-Move hoặc Dash) với gia tốc/giảm tốc mượt
    const keys = keysRef.current;
    let moveForward = 0;
    let moveRight = 0;
    if (!inputBlocked && !lockedToDesk) {
      if (keys.has("KeyW") || keys.has("ArrowUp")) moveForward += 1;
      if (keys.has("KeyS") || keys.has("ArrowDown")) moveForward -= 1;
      if (keys.has("KeyD") || keys.has("ArrowRight")) moveRight += 1;
      if (keys.has("KeyA") || keys.has("ArrowLeft")) moveRight -= 1;
    }

    const inPoolWater =
      !self.seatedAt && isInsideSwimmingPool(self.x, self.z, zone);
    if (inPoolWater && !swamOnceRef.current) {
      swamOnceRef.current = true;
      onSwimmingStarted?.();
    }
    const activeDriving =
      isDriving && zone === "city" && !self.seatedAt && !inPoolWater;
    const activeCraftDef = activeDriving ? CITY_FLEET_BY_ID[vehicleId] : null;
    const activeCraftDomain = activeCraftDef?.domain ?? "land";
    const activeVehicleSpeed = activeCraftDef?.speed ?? 12.6;
    const shoreEval =
      zone === "city" && !activeDriving && !self.seatedAt
        ? evaluateOceanSurfaceAndShore({
            x: self.x,
            z: self.z,
            islandBounds: layout.bounds,
            isDiving,
            elapsedSec: clock.getElapsedTime(),
          })
        : null;
    const inOceanSwimOrDive = Boolean(
      shoreEval &&
        (shoreEval.inSurfaceSwim ||
          shoreEval.inDeepScuba ||
          shoreEval.inShallowBeach ||
          shoreEval.nearestIslandId !== null)
    );
    const activeScubaDiving = Boolean(shoreEval?.inDeepScuba);
    if (!isDiving) {
      autoSurfaceNotifiedRef.current = false;
    } else if (!activeDriving && shoreEval?.shouldAutoSurface) {
      if (!autoSurfaceNotifiedRef.current) {
        autoSurfaceNotifiedRef.current = true;
        onAutoExitDiveToLand?.();
      }
    } else if (activeScubaDiving) {
      autoSurfaceNotifiedRef.current = false;
    }

    const targetSpeed = isDashing
      ? 15.2
      : activeDriving
        ? activeVehicleSpeed
        : activeScubaDiving
          ? seaScooterOn
            ? 13.8
            : 8.6
          : isTurbo
            ? 8.8
            : 6.2;

    let desiredVx = 0;
    let desiredVz = 0;

    if (isDashing) {
      desiredVx = dashDirRef.current.x * targetSpeed;
      desiredVz = dashDirRef.current.z * targetSpeed;
    } else if (moveForward !== 0 || moveRight !== 0) {
      self.targetX = null;
      self.targetZ = null;
      waypointQueueRef.current = [];
      wallBlockedTimerRef.current = 0;
      if (self.seatedAt) {
        self.seatedAt = null;
        self.y =
          zone === "city"
            ? evaluateMultiFloorElevation(self.x, self.z, self.y).floorY
            : 0;
      }
      if (clickTargetRef.current !== null) {
        clickTargetRef.current = null;
        setClickTarget(null);
      }

      // W/A/S/D tự động khớp chính xác theo góc Isometric 90° hiện hành (Bắc · Đông · Nam · Tây)
      const baseAngle = targetIsoYawRef.current;
      const forwardX = -Math.sin(baseAngle);
      const forwardZ = -Math.cos(baseAngle);
      const rightX = Math.cos(baseAngle);
      const rightZ = -Math.sin(baseAngle);

      let dirX = forwardX * moveForward + rightX * moveRight;
      let dirZ = forwardZ * moveForward + rightZ * moveRight;
      const len = Math.hypot(dirX, dirZ) || 1;
      dirX /= len;
      dirZ /= len;
      desiredVx = dirX * targetSpeed;
      desiredVz = dirZ * targetSpeed;
    } else if (
      !lockedToDesk &&
      self.targetX !== null &&
      self.targetZ !== null
    ) {
      let dx = self.targetX - self.x;
      let dz = self.targetZ - self.z;
      let dist = Math.hypot(dx, dz);

      // Chuyển mượt qua các waypoint trung gian (cầu thang/thang cuốn -> ngưỡng cửa trong -> ngưỡng cửa ngoài -> đích) không khựng tốc độ!
      while (waypointQueueRef.current.length > 1 && dist < 0.46) {
        waypointQueueRef.current.shift();
        const nextWp = waypointQueueRef.current[0];
        self.targetX = nextWp.x;
        self.targetZ = nextWp.z;
        wallBlockedTimerRef.current = 0;
        dx = self.targetX - self.x;
        dz = self.targetZ - self.z;
        dist = Math.hypot(dx, dz);
      }

      if (dist < 0.28) {
        waypointQueueRef.current = [];
        wallBlockedTimerRef.current = 0;
        self.targetX = null;
        self.targetZ = null;
        if (clickTargetRef.current !== null) {
          clickTargetRef.current = null;
          setClickTarget(null);
        }
      } else {
        const hasMoreWaypoints = waypointQueueRef.current.length > 1;
        const approachSpeed = hasMoreWaypoints
          ? targetSpeed
          : Math.min(targetSpeed, dist * 7.5);
        desiredVx = (dx / dist) * approachSpeed;
        desiredVz = (dz / dist) * approachSpeed;
      }
    }

    // Gia tốc / giảm tốc mượt (Game Feel)
    const hasInput = Math.hypot(desiredVx, desiredVz) > 0.05;
    const rate = isDashing ? 50 : hasInput ? 32 : 24;
    const blend = Math.min(1, 1 - Math.exp(-rate * dt));
    curVelRef.current.x += (desiredVx - curVelRef.current.x) * blend;
    curVelRef.current.z += (desiredVz - curVelRef.current.z) * blend;
    if (!hasInput && Math.hypot(curVelRef.current.x, curVelRef.current.z) < 0.06) {
      curVelRef.current.x = 0;
      curVelRef.current.z = 0;
    }

    // 1b) Mô phỏng Xe Điện Tự Hành (phanh dừng đèn đỏ + phanh nhường người đi bộ, 0 đi xuyên qua người!)
    if (zone === "city") {
      const roadObstacles = [
        { x: self.x, z: self.z, y: self.y },
        ...Object.values(remotePlayersRef.current)
          .filter((p) => p.zone === "city")
          .map((p) => ({ x: p.x, z: p.z, y: p.y })),
        ...npcPositionsRef.current,
      ];
      const shuttleStep = stepCityShuttles(
        shuttlesRef.current,
        dt,
        clock.getElapsedTime(),
        roadObstacles
      );
      shuttlesRef.current = shuttleStep.shuttles;
      if (shuttleStep.anyNewlyHonked && now > shuttleHornCooldownRef.current) {
        shuttleHornCooldownRef.current = now + 3600;
        classroomAudio.play("quiz_tick");
      }
    }

    // 1c) Đi chung Xe / Du thuyền / Trực thăng của bạn cùng lớp (Co-op Carpool & Yacht Party!)
    const hostDriver =
      zone === "city" && passengerOfUserId
        ? remotePlayersRef.current[passengerOfUserId]
        : undefined;
    if (passengerOfUserId) {
      if (
        !hostDriver ||
        !hostDriver.isDriving ||
        hostDriver.zone !== "city" ||
        moveForward !== 0 ||
        moveRight !== 0 ||
        self.isJumping
      ) {
        onHopOffPassenger?.();
      } else {
        const seatWorld = computePassengerWorldPosition(
          hostDriver,
          hostDriver.vehicleId,
          passengerSeatIndex
        );
        self.x = seatWorld.x;
        self.y = seatWorld.y;
        self.z = seatWorld.z;
        self.yaw = seatWorld.yaw;
        self.vx = hostDriver.vx;
        self.vz = hostDriver.vz;
        self.targetX = null;
        self.targetZ = null;
        waypointQueueRef.current = [];
        wallBlockedTimerRef.current = 0;
      }
    }

    const elevatedBuildingColliders =
      zone === "city" && activeCraftDomain !== "air"
        ? getElevatedBuildingCollidersForY(self.x, self.z, self.y)
        : null;
    // TUYỆT ĐỐI giữ nguyên tường nhà, bờ rào, cửa đóng & quầy tiệm kể cả khi đang nhảy (Space)!
    // Chỉ khi bay Trực thăng trên không (`activeCraftDomain === "air"`) mới bay vượt nóc nhà.
    const activeColliders =
      activeCraftDomain === "air"
        ? []
        : elevatedBuildingColliders !== null
          ? elevatedBuildingColliders
          : zone === "city"
            ? [
                ...layout.colliders,
                ...getActiveDoorColliders(openDoors),
                ...getShuttleColliders(shuttlesRef.current),
              ]
            : layout.colliders;
    if (
      !passengerOfUserId &&
      Math.hypot(curVelRef.current.x, curVelRef.current.z) > 0.01 &&
      !lockedToDesk
    ) {
      const resolved =
        zone === "city"
          ? resolveMultiDomainMovement({
              prevX: self.x,
              prevZ: self.z,
              nextX: self.x + curVelRef.current.x * dt,
              nextZ: self.z + curVelRef.current.z * dt,
              craftId: activeDriving ? vehicleId : null,
              isDriving: activeDriving,
              islandBounds: layout.bounds,
              landColliders: activeColliders,
            })
          : resolveCollision(
              self.x,
              self.z,
              self.x + curVelRef.current.x * dt,
              self.z + curVelRef.current.z * dt,
              activeColliders,
              undefined,
              layout.bounds
            );
      self.x = resolved.x;
      self.z = resolved.z;
      self.vx = (self.x - prevX) / Math.max(dt, 0.001);
      self.vz = (self.z - prevZ) / Math.max(dt, 0.001);
      self.isRunning = isTurbo || isDashing || Math.hypot(self.vx, self.vz) > 5.0;

      const moveSpeed = Math.hypot(curVelRef.current.x, curVelRef.current.z);
      if (moveSpeed > 0.25) {
        const targetYaw = Math.atan2(curVelRef.current.x, curVelRef.current.z);
        self.yaw +=
          shortestAngleDelta(self.yaw, targetYaw) * (1 - Math.exp(-20 * dt));
      }

      // Chống chạy tại chỗ đập đầu vào tường / hàng rào / bàn quầy khi Click-to-Move gặp vật cản bất kỳ!
      if (
        moveForward === 0 &&
        moveRight === 0 &&
        !isDashing &&
        self.targetX !== null &&
        self.targetZ !== null
      ) {
        const wantedSpeed = Math.hypot(desiredVx, desiredVz);
        const actualSpeed = Math.hypot(self.vx, self.vz);
        if (wantedSpeed > 1.2 && actualSpeed < Math.min(0.45, wantedSpeed * 0.14)) {
          wallBlockedTimerRef.current += dt;
          if (wallBlockedTimerRef.current >= 0.22) {
            waypointQueueRef.current = [];
            wallBlockedTimerRef.current = 0;
            self.targetX = null;
            self.targetZ = null;
            curVelRef.current = { x: 0, z: 0 };
            self.vx = 0;
            self.vz = 0;
            self.isRunning = false;
            if (clickTargetRef.current !== null) {
              clickTargetRef.current = null;
              setClickTarget(null);
            }
          }
        } else {
          wallBlockedTimerRef.current = Math.max(
            0,
            wallBlockedTimerRef.current - dt * 2.5
          );
        }
      }
    } else {
      if (!passengerOfUserId && !self.seatedAt && !lockedToDesk && activeCraftDomain !== "air") {
        const depen = depenetrateCircleFromColliders(
          self.x,
          self.z,
          0.44,
          activeColliders
        );
        self.x = depen.x;
        self.z = depen.z;
      }
      self.vx = 0;
      self.vz = 0;
      self.isRunning = false;
    }

    // Chống xuyên thấu 100% với thân Xe Điện, Xe Hàng Rong Di Động & Người đi bộ NPC trên đường bộ (không đẩy xuyên tường!)
    if (
      zone === "city" &&
      !self.seatedAt &&
      !lockedToDesk &&
      !inOceanSwimOrDive &&
      activeCraftDomain !== "air" &&
      activeCraftDomain !== "sea" &&
      activeCraftDomain !== "submersible"
    ) {
      const liveRoamingVendors = ROAMING_STREET_VENDORS.map((v) =>
        computeRoamingVendorTransformAtTime(v, clock.getElapsedTime())
      );
      const bodyPush = resolveShuttleAndNpcBodyPush(
        self.x,
        self.z,
        self.y,
        shuttlesRef.current,
        npcPositionsRef.current,
        0.44,
        liveRoamingVendors
      );
      if (bodyPush.x !== self.x || bodyPush.z !== self.z) {
        const pushSafe = resolveMultiDomainMovement({
          prevX: self.x,
          prevZ: self.z,
          nextX: bodyPush.x,
          nextZ: bodyPush.z,
          craftId: activeDriving ? vehicleId : null,
          isDriving: activeDriving,
          islandBounds: layout.bounds,
          landColliders: activeColliders,
        });
        self.x = pushSafe.x;
        self.z = pushSafe.z;
      }
    }
    selfPosRef.current = { x: self.x, y: self.y, z: self.z };
    liveLabelFocusTarget.x = self.x;
    liveLabelFocusTarget.y = self.y;
    liveLabelFocusTarget.z = self.z;
    liveLabelFocusTarget.active = true;

    // Mô phỏng vật lý nảy/lướt/nổi nước cho toàn bộ 14 đồ vật 3D cầm nắm được + Bắt bóng trên không & Úp rổ 3D!
    if (zone === "city" && activeGrabbablesRef.current.length > 0) {
      const prevProps = activeGrabbablesRef.current;
      const steppedProps = stepGrabbableProps(
        prevProps,
        dt,
        clock.getElapsedTime(),
        layout.bounds,
        CITY_POOL_WATER_BOUNDS,
        activeColliders,
        draggingPropIdRef.current
      );
      activeGrabbablesRef.current = steppedProps;

      const throwMap = propThrowersRef?.current ?? {};
      for (let pi = 0; pi < steppedProps.length; pi += 1) {
        const nextP = steppedProps[pi];
        const prevP = prevProps[pi] ?? nextP;
        const throwInfo = throwMap[nextP.id];

        // Bắt dính đồ vật do bạn cùng lớp ném chuyền sang!
        if (
          throwInfo &&
          onCatchFlyingProp &&
          canCatchFlyingProp(
            nextP,
            throwInfo.userId,
            self.userId,
            self,
            Boolean(heldPropKind)
          )
        ) {
          delete throwMap[nextP.id];
          onCatchFlyingProp(
            nextP.id,
            nextP.kind,
            throwInfo.userId,
            throwInfo.fullName
          );
          break;
        }

        // Ném Bóng rổ ngoài phố lọt thẳng vào Vành Rổ 3D ở Khu Liên Hợp Thể Thao!
        if (
          nextP.kind === "basketball" &&
          throwInfo?.userId === self.userId &&
          onStreetBasketballScored &&
          now > hoopScoreCooldownRef.current
        ) {
          const swish = detectBasketballHoopSwish(prevP, nextP, nextP.vy);
          if (swish) {
            hoopScoreCooldownRef.current = now + 2200;
            const shotDist = Math.hypot(
              swish.x - throwInfo.originX,
              swish.z - throwInfo.originZ
            );
            delete throwMap[nextP.id];
            onStreetBasketballScored(swish.hoopId, shotDist);
          }
        }
      }
    }

    // 2) Bệ phóng Nhảy Cao + Chìm nước Hồ Bơi + Độ cao Sóng Biển / Trực Thăng / Đĩa Bay + Trọng lực
    const atSeaNow =
      zone === "city" && isPositionAtSea(self.x, self.z, layout.bounds);
    const craftElevY = activeDriving
      ? computeCraftElevationY(
          vehicleId,
          true,
          atSeaNow,
          clock.getElapsedTime(),
          self.x,
          self.z,
          layout.bounds
        )
      : 0;
    const oceanSwimmerY = shoreEval ? shoreEval.targetY : 0;
    const multiFloorEval =
      zone === "city" && !activeDriving && !self.seatedAt
        ? evaluateMultiFloorElevation(self.x, self.z, self.y)
        : null;
    const buildingFloorY = multiFloorEval ? multiFloorEval.floorY : 0;
    if (
      multiFloorEval &&
      multiFloorEval.escalatorBoostVz !== 0 &&
      moveForward >= 0 &&
      !lockedToDesk
    ) {
      self.z = Math.max(-60.6, self.z + multiFloorEval.escalatorBoostVz * dt);
    }
    const targetFloorY =
      !self.seatedAt && isInsideSwimmingPool(self.x, self.z, zone)
        ? -0.46
        : activeDriving
          ? craftElevY
          : buildingFloorY > 0.01
            ? buildingFloorY
            : oceanSwimmerY;

    if (
      !lockedToDesk &&
      activeCraftDomain === "land" &&
      self.y <= targetFloorY + 0.16 &&
      now > jumpPadCooldownRef.current
    ) {
      const pad = findActiveJumpPad(self.x, self.z, zone);
      if (pad) {
        verticalVelRef.current = pad.launchVy;
        jumpsUsedRef.current = 1;
        self.isJumping = true;
        jumpPadCooldownRef.current = now + 700;
        classroomAudio.play("jump_pad");
      }
    }

    if (passengerOfUserId && hostDriver?.isDriving) {
      lastGroundedAtRef.current = now;
    } else if (
      ((activeDriving &&
        (activeCraftDomain === "sea" ||
          activeCraftDomain === "submersible" ||
          activeCraftDomain === "air" ||
          activeCraftDomain === "amphibious")) ||
        activeScubaDiving ||
        Boolean(shoreEval?.inSurfaceSwim) ||
        Boolean(shoreEval?.inShallowBeach) ||
        Boolean(multiFloorEval?.onRamp)) &&
      !self.isJumping
    ) {
      self.y += (targetFloorY - self.y) * Math.min(1, dt * 18.0);
      lastGroundedAtRef.current = now;
    } else if (self.isJumping || self.y > targetFloorY + 0.02) {
      verticalVelRef.current -= 22.5 * dt;
      self.y += verticalVelRef.current * dt;
      if (self.y <= targetFloorY) {
        self.y = targetFloorY;
        verticalVelRef.current = 0;
        self.isJumping = false;
        jumpsUsedRef.current = 0;
        lastGroundedAtRef.current = now;
      }
    } else {
      if (!self.seatedAt && self.y < targetFloorY) {
        self.y += (targetFloorY - self.y) * Math.min(1, dt * 12.0);
        if (Math.abs(targetFloorY - self.y) < 0.015) {
          self.y = targetFloorY;
        }
      }
      lastGroundedAtRef.current = now;
    }

    const speedMag = Math.hypot(self.vx, self.vz);
    if (speedMag > 0.8 && !self.isJumping && !self.seatedAt) {
      stepSoundCooldownRef.current -= dt;
      if (stepSoundCooldownRef.current <= 0) {
        classroomAudio.play("step");
        stepSoundCooldownRef.current = self.isRunning ? 0.24 : 0.34;
      }
    }

    if (self.emote && self.emoteExpiresAt > 0 && now > self.emoteExpiresAt) {
      self.emote = null;
    }
    if (self.speechBubble && self.speechExpiresAt > 0 && now > self.speechExpiresAt) {
      self.speechBubble = null;
    }

    // 2b) Mô phỏng Bình Dưỡng Khí Oxy Tuần Hoàn & Báo trạng thái Lặn Biển (~4 Hz, 0 re-render khi ở trên đảo!)
    const inSubmarineNow = activeDriving && activeCraftDomain === "submersible";
    if (zone === "city") {
      const oxyStep = stepDivingOxygen({
        currentOxygen: oxygenPctRef.current,
        isDiving: activeScubaDiving,
        inSubmarine: inSubmarineNow,
        x: self.x,
        z: self.z,
        dt,
      });
      oxygenPctRef.current = oxyStep.nextOxygen;

      diveStatusTimerRef.current += dt;
      if (
        oxyStep.depletedToZero ||
        oxyStep.refilledByVent ||
        diveStatusTimerRef.current >= 0.25
      ) {
        diveStatusTimerRef.current = 0;
        const atSeaOrWater =
          atSeaNow || inOceanSwimOrDive || activeScubaDiving || inSubmarineNow;
        if (atSeaOrWater || oxygenPctRef.current < 99.5) {
          onOceanDiveStatusTick?.({
            atSeaWater: atSeaOrWater,
            depthMeters: Math.max(0, -(self.y + 1.16)),
            oxygenPct: oxygenPctRef.current,
            oxygenRefilled: oxyStep.refilledByVent,
            oxygenDepleted: oxyStep.depletedToZero,
            x: self.x,
            z: self.z,
          });
        }
      }
    }

    // 3) Gửi Waypoint/Delta sync (đồng bộ luôn Phương tiện, Lặn biển Scuba, Đồ cầm tay, Đi chung xe & Cấp Thú cưng!)
    self.isDriving = activeDriving;
    self.isDiving = activeScubaDiving;
    self.vehicleId = activeDriving ? vehicleId : null;
    self.heldPropKind = heldPropKind;
    self.passengerOfUserId = passengerOfUserId;
    self.passengerSeatIndex = passengerSeatIndex;
    self.petEvolutionTier = petEvolutionTier;

    const packet: MovePacket = {
      userId: self.userId,
      zone: self.zone,
      x: Number(self.x.toFixed(2)),
      y: Number(self.y.toFixed(2)),
      z: Number(self.z.toFixed(2)),
      yaw: Number(self.yaw.toFixed(2)),
      targetX: self.targetX !== null ? Number(self.targetX.toFixed(2)) : null,
      targetZ: self.targetZ !== null ? Number(self.targetZ.toFixed(2)) : null,
      vx: Number(self.vx.toFixed(2)),
      vz: Number(self.vz.toFixed(2)),
      isRunning: self.isRunning,
      isJumping: self.isJumping,
      isDashing: self.isDashing,
      seatedAt: self.seatedAt,
      isDriving: activeDriving,
      isDiving: activeScubaDiving,
      vehicleId: activeDriving ? vehicleId : null,
      heldPropKind,
      fishingRodTier,
      passengerOfUserId,
      passengerSeatIndex,
      petEvolutionTier,
      ts: now,
    };
    if (syncRef.current.shouldEmit(packet)) {
      onEmitMove(packet);
    }

    // 4) Nội suy 60 FPS bạn cùng lớp
    const remotes = remotePlayersRef.current;
    const targets = remoteTargetsRef.current;
    for (const [uid, remote] of Object.entries(remotes)) {
      const tgt = targets[uid];
      if (tgt) {
        remotes[uid] = interpolateRemotePlayer(remote, tgt, dt);
      }
      if (remotes[uid].emote && remotes[uid].emoteExpiresAt > 0 && now > remotes[uid].emoteExpiresAt) {
        remotes[uid].emote = null;
      }
      if (remotes[uid].speechBubble && remotes[uid].speechExpiresAt > 0 && now > remotes[uid].speechExpiresAt) {
        remotes[uid].speechBubble = null;
      }
    }

    const allPlayers: PlayerState[] = [self, ...Object.values(remotes)];
    const sameZonePlayers = allPlayers.filter((p) => p.zone === zone);

    // 5) Tia Năng Lượng Luma Spark (Phím F)
    if (sparksRef.current.length > 0) {
      const stepped = stepSparkProjectiles(sparksRef.current, dt, now);
      const survivors: SparkProjectile[] = [];
      for (const s of stepped) {
        let consumed = false;
        if (
          zone === "arena" &&
          roomState.activeGame?.kind === "boss_raid" &&
          roomState.activeGame.status === "active" &&
          Math.hypot(
            s.x - roomState.activeGame.bossX,
            s.z - roomState.activeGame.bossZ
          ) < 1.95
        ) {
          consumed = true;
          if (s.ownerId === self.userId) {
            onBossHit(1, null);
          }
        }
        // Bắn Tia Luma [F] hạ nhiệt khẩn cấp Tủ Server trong game Giải Cứu Trạm Server!
        if (
          !consumed &&
          zone === "arena" &&
          roomState.activeGame?.kind === "server_rescue" &&
          roomState.activeGame.status === "active"
        ) {
          const hitRack = roomState.activeGame.racks.find(
            (r) => Math.hypot(s.x - r.x, s.z - r.z) < 1.65
          );
          if (hitRack) {
            consumed = true;
            if (s.ownerId === self.userId) {
              onServerSparkCool?.(hitRack.id);
            }
          }
        }
        // Bắn Tia Luma [F] bắt trực tiếp Quái Vật Bug ngoài Thành Phố!
        if (
          !consumed &&
          zone === "city" &&
          bugHunt &&
          s.ownerId === self.userId
        ) {
          const hitBug = bugHunt.bugs.find(
            (b) => !b.caughtByName && Math.hypot(s.x - b.x, s.z - b.z) < 1.55
          );
          if (hitBug) {
            consumed = true;
            onCatchBugMonster?.(hitBug);
          }
        }
        if (
          !consumed &&
          s.ownerId !== self.userId &&
          Math.hypot(s.x - self.x, s.z - self.z) < 0.85
        ) {
          consumed = true;
          verticalVelRef.current = 5.6;
          self.isJumping = true;
          self.emote = "fireworks";
          self.emoteExpiresAt = now + 1800;
          classroomAudio.play("spark_hit");
          // Trong game Cướp Cờ: bị đối thủ bắn Tia Luma trúng khi đang cầm cờ → rớt cờ về căn cứ!
          if (
            zone === "arena" &&
            roomState.activeGame?.kind === "capture_flag" &&
            roomState.activeGame.status === "active"
          ) {
            const ctf = roomState.activeGame;
            const myTeam = ctf.teamByUser[self.userId] ?? "blue";
            const enemyTeam: TeamSide = myTeam === "blue" ? "orange" : "blue";
            if (ctf.flags[enemyTeam].carrierId === self.userId) {
              onFlagAction({
                action: "return",
                flagTeam: enemyTeam,
                taggerName: s.ownerName,
              });
            }
          }
          onSparkHitPlayer(s.ownerName);
        }
        if (!consumed) survivors.push(s);
      }
      sparksRef.current = survivors;
    }

    // 6) Mini-Games trong Đấu trường sạch (`arena`)
    if (zone === "arena" && roomState.activeGame?.kind === "boss_raid" && roomState.activeGame.status === "active") {
      for (const orb of roomState.activeGame.orbs) {
        if (!orb.collected && Math.hypot(self.x - orb.x, self.z - orb.z) < 1.3) {
          onBossHit(3, orb.id);
          break;
        }
      }
      if (
        now > laserHitCooldownRef.current &&
        isHitByBossLaser(self, roomState.activeGame, now)
      ) {
        laserHitCooldownRef.current = now + 1600;
        const dx = self.x - roomState.activeGame.bossX;
        const dz = self.z - roomState.activeGame.bossZ;
        const len = Math.hypot(dx, dz) || 1;
        const pushed = resolveCollision(
          self.x,
          self.z,
          self.x + (dx / len) * 2.5,
          self.z + (dz / len) * 2.5,
          [],
          undefined,
          layout.bounds
        );
        self.x = pushed.x;
        self.z = pushed.z;
        verticalVelRef.current = 6.2;
        self.isJumping = true;
        classroomAudio.play("laser_zap");
        onLaserHit();
      }
    }

    // 6b) Game đồng đội 🎨 Tô Màu Chiếm Lãnh Thổ (Splatoon Turf War)
    if (
      zone === "arena" &&
      roomState.activeGame?.kind === "turf_war" &&
      roomState.activeGame.status === "active" &&
      self.y < 0.5 &&
      now > turfPaintCooldownRef.current
    ) {
      const myTeam = roomState.activeGame.teamByUser[self.userId] ?? "blue";
      const hitIds = findPaintableTurfTileIds(
        self.x,
        self.z,
        myTeam,
        roomState.activeGame.tiles,
        1.35
      );
      if (hitIds.length > 0) {
        turfPaintCooldownRef.current = now + 140;
        onTurfPaint(hitIds, myTeam);
      }
    }

    // 6c) Game đồng đội 🚩 Cướp Cờ Mã Nguồn (Gimkit / Roblox Capture the Code)
    if (
      zone === "arena" &&
      roomState.activeGame?.kind === "capture_flag" &&
      roomState.activeGame.status === "active" &&
      now > flagCooldownRef.current
    ) {
      const ctf = roomState.activeGame;
      const myTeam = ctf.teamByUser[self.userId] ?? "blue";
      const enemyTeam: TeamSide = myTeam === "blue" ? "orange" : "blue";
      const enemyFlag = ctf.flags[enemyTeam];
      const myBase = CTF_BASE_POS[myTeam];

      // Chạm cờ đối thủ để nhặt lên lưng!
      if (
        !enemyFlag.carrierId &&
        Math.hypot(self.x - enemyFlag.x, self.z - enemyFlag.z) < 1.55
      ) {
        flagCooldownRef.current = now + 700;
        onFlagAction({
          action: "pickup",
          flagTeam: enemyTeam,
          userId: self.userId,
          fullName: self.fullName,
        });
      }
      // Mang cờ đối thủ chạy về căn cứ nhà → GHI ĐIỂM!
      if (
        enemyFlag.carrierId === self.userId &&
        Math.hypot(self.x - myBase.x, self.z - myBase.z) < 2.25
      ) {
        flagCooldownRef.current = now + 1000;
        onFlagAction({
          action: "score",
          scoringTeam: myTeam,
          userId: self.userId,
          fullName: self.fullName,
        });
      }
      // Thủ nhà: chạm vào kẻ địch đang cầm cờ đội mình → cướp lại cờ ngay!
      const myFlag = ctf.flags[myTeam];
      if (myFlag.carrierId && myFlag.carrierId !== self.userId) {
        const carrier = sameZonePlayers.find((p) => p.userId === myFlag.carrierId);
        if (carrier && Math.hypot(self.x - carrier.x, self.z - carrier.z) < 1.25) {
          flagCooldownRef.current = now + 900;
          onFlagAction({
            action: "return",
            flagTeam: myTeam,
            taggerName: self.fullName,
          });
        }
      }
    }

    if (
      zone === "arena" &&
      roomState.activeGame?.kind === "lava_floor" &&
      roomState.activeGame.status === "active" &&
      !roomState.activeGame.eliminated[self.userId]
    ) {
      if (isPlayerOnLavaTile(self, roomState.activeGame)) {
        self.x = 0;
        self.z = 9.2;
        verticalVelRef.current = 8.0;
        self.isJumping = true;
        self.targetX = null;
        self.targetZ = null;
        setClickTarget(null);
        classroomAudio.play("lava_drop");
        onLavaEliminated(roomState.activeGame.round);
      }
    }

    if (
      zone === "arena" &&
      roomState.activeGame?.kind === "gem_rush" &&
      roomState.activeGame.status === "active"
    ) {
      const touched = findTouchedGem(
        self,
        roomState.activeGame.gems,
        now < magnetUntilRef.current
      );
      if (touched) {
        if (touched.kind === "trap_bug") {
          comboCountRef.current = 0;
          classroomAudio.play("quiz_wrong");
          onClaimGem(touched, 1);
        } else {
          if (now - lastGemAtRef.current < 3200) {
            comboCountRef.current = Math.min(4, comboCountRef.current + 1);
          } else {
            comboCountRef.current = 1;
          }
          lastGemAtRef.current = now;
          if (touched.kind === "turbo_magnet") {
            turboUntilRef.current = now + 5500;
            magnetUntilRef.current = now + 6000;
            classroomAudio.play("turbo");
          } else {
            classroomAudio.play("gem_pickup");
          }
          onClaimGem(touched, comboCountRef.current);
        }
      }
    }

    if (zone === "arena" && roomState.activeGame?.kind === "code_freeze" && self.role === "student") {
      if (
        roomState.activeGame.status === "red" &&
        now > redLightGraceRef.current &&
        isMovingDuringRedLight({ x: prevX, z: prevZ }, self, 0.04)
      ) {
        self.x = ((self.userId.charCodeAt(0) % 7) - 3) * 1.4;
        self.z = 9.0;
        self.targetX = null;
        self.targetZ = null;
        setClickTarget(null);
        classroomAudio.play("quiz_wrong");
        onCodeFreezeCaught();
      } else if (
        roomState.activeGame.status === "green" &&
        self.z <= -6.1 &&
        !roomState.activeGame.winners.includes(self.userId)
      ) {
        classroomAudio.play("quiz_win");
        onCodeFreezeFinish();
      }
    }

    // 6f) Mini-Game 🌉 Cầu Kính Thuật Toán (Glass Bridge)
    if (
      zone === "arena" &&
      roomState.activeGame?.kind === "glass_bridge" &&
      roomState.activeGame.status === "active" &&
      now > glassStepCooldownRef.current
    ) {
      const stepHit = detectGlassBridgeStep(self, roomState.activeGame);
      if (stepHit?.kind === "goal") {
        if (
          !roomState.activeGame.finishers.some((f) => f.userId === self.userId)
        ) {
          glassStepCooldownRef.current = now + 1200;
          classroomAudio.play("quiz_win");
          onGlassBridgeStep?.(0, "left", true);
        }
      } else if (stepHit?.kind === "panel") {
        const row = roomState.activeGame.rows[stepHit.rowIndex];
        if (!stepHit.isSafe) {
          glassStepCooldownRef.current = now + 900;
          self.x = 0;
          self.z = 9.8;
          verticalVelRef.current = 7.4;
          self.isJumping = true;
          self.targetX = null;
          self.targetZ = null;
          setClickTarget(null);
          classroomAudio.play("lava_drop");
          onGlassBridgeStep?.(stepHit.rowIndex, stepHit.side, false);
        } else if (row && !row.revealedSafe) {
          glassStepCooldownRef.current = now + 400;
          classroomAudio.play("gem_pickup");
          onGlassBridgeStep?.(stepHit.rowIndex, stepHit.side, false);
        }
      }
    }

    // 6g) Đường Đua F1 & Ca Nô Grand Prix trực tiếp ngoài Thành Phố 3D
    if (zone === "city" && grandPrixRace?.status === "racing") {
      onGrandPrixFramePos?.(self.x, self.z);
    }

    // 7) Bóng đá vật lý (mô phỏng trực tiếp ngay tại Sân vận động Thành Phố, Sân chơi & Sân 3-5-7!)
    if (zone === "city" || zone === "playground" || zone === "soccer_field") {
      const activePitch = getActiveSoccerBounds(zone);
      const ballStep = stepSoccerBall(
        soccerBallRef.current,
        sameZonePlayers,
        dt,
        now,
        activePitch
      );
      soccerBallRef.current = ballStep.ball;
      if (ballStep.kicked) {
        classroomAudio.play("kick");
        if (now - ballBroadcastCooldownRef.current > 180) {
          ballBroadcastCooldownRef.current = now;
          onEmitBall(ballStep.ball);
        }
      }
      if (ballStep.scoredSide) {
        classroomAudio.play("goal");
        onEmitBall(ballStep.ball);
        onGoalScored(ballStep.ball.lastKickerName ?? "Cầu thủ CodeLuma");
      }
    }

    // 7b) Thu thập Tinh thể Tri thức 3D quanh Thành phố (chạm là nhận thưởng Xu + XP + Mẹo Code!)
    if (zone === "city" && onCollectCrystal) {
      for (const crystal of CITY_KNOWLEDGE_CRYSTALS) {
        if (
          !collectedCrystals.includes(crystal.id) &&
          !claimedCrystalsRef.current.has(crystal.id) &&
          Math.hypot(self.x - crystal.x, self.z - crystal.z) < 1.45
        ) {
          claimedCrystalsRef.current.add(crystal.id);
          classroomAudio.play("gem_pickup");
          onCollectCrystal(crystal.id);
          break;
        }
      }
      // 7c) Khám phá 6 Phao Hải Trình trên Đại dương 360° khi lái tàu thuyền / trực thăng ra khơi!
      if (onDiscoverSeaBuoy) {
        for (const buoy of SEA_VOYAGE_BUOYS) {
          if (
            !discoveredBuoysRef.current.has(buoy.id) &&
            Math.hypot(self.x - buoy.x, self.z - buoy.z) < 4.8
          ) {
            discoveredBuoysRef.current.add(buoy.id);
            classroomAudio.play("bell");
            onDiscoverSeaBuoy(buoy.id, `${buoy.emoji} ${buoy.name}`);
            break;
          }
        }
      }
    }

    // 8) Camera Isometric khóa chuẩn + Xoay cung tròn 4 góc 90° + Chế độ Drone Flycam Điện Ảnh quay Kỷ yếu!
    if (flycamRef.current) {
      const elapsed = now - flycamRef.current.startedAt;
      const prog = Math.min(1, elapsed / FLYCAM_TOUR_DURATION_MS);
      const pose = sampleFlycamTourPose(prog);
      camera.position.set(pose.camX, pose.camY, pose.camZ);
      camera.lookAt(pose.lookX, pose.lookY, pose.lookZ);
      const pct = Math.round(prog * 100);
      if (pct !== flycamRef.current.lastPct) {
        flycamRef.current.lastPct = pct;
        flycamRef.current.onProgress(pct, pose.caption);
      }
      if (prog >= 1) {
        const finishedTour = flycamRef.current;
        flycamRef.current = null;
        if (
          finishedTour.recorder &&
          finishedTour.recorder.state !== "inactive"
        ) {
          finishedTour.recorder.stop();
        } else {
          finishedTour.onFinished(null);
        }
      }
    } else if (
      roomState.photoBoothCountdown !== null &&
      (zone === "playground" || zone === "city")
    ) {
      const pb = zone === "city" ? CITY_LANDMARKS.photoBooth : PHOTO_BOOTH_CENTER;
      const camPos = new THREE.Vector3(pb.x, 2.5, pb.z + 6.4);
      camera.position.lerp(camPos, 1 - Math.exp(-10 * dt));
      camera.lookAt(pb.x, 1.55, pb.z - 1.2);
    } else if (tvMode) {
      const camPos = new THREE.Vector3(
        zone === "city" ? -24.0 : 0,
        15.5,
        zone === "city" ? -12.0 : 16.5
      );
      camera.position.lerp(camPos, 1 - Math.exp(-10 * dt));
      camera.lookAt(
        zone === "city" ? -24.0 : 0,
        1.2,
        zone === "city" ? -28.0 : -1.8
      );
    } else if (focusUserId) {
      const targetPlayer = sameZonePlayers.find((p) => p.userId === focusUserId);
      if (targetPlayer) {
        const camPos = new THREE.Vector3(
          targetPlayer.x + 3.4,
          targetPlayer.y + 4.4,
          targetPlayer.z + 5.2
        );
        camera.position.lerp(camPos, 1 - Math.exp(-10 * dt));
        camera.lookAt(targetPlayer.x, targetPlayer.y + 1.1, targetPlayer.z);
      }
    } else {
      const followScale = zone === "city" ? 1.0 : 0.58;
      const targetFocusX = self.x * followScale;
      const targetFocusZ = self.z * followScale;
      const followBlend = 1 - Math.exp(-16 * dt);
      followPosRef.current.x +=
        (targetFocusX - followPosRef.current.x) * followBlend;
      followPosRef.current.z +=
        (targetFocusZ - followPosRef.current.z) * followBlend;

      const yawDelta = shortestAngleDelta(
        isoYawRef.current,
        targetIsoYawRef.current
      );
      if (Math.abs(yawDelta) > 0.0005) {
        isoYawRef.current += yawDelta * (1 - Math.exp(-15 * dt));
      } else {
        isoYawRef.current = targetIsoYawRef.current;
      }

      smoothZoomRef.current +=
        (zoomFactorRef.current - smoothZoomRef.current) *
        (1 - Math.exp(-16 * dt));

      const elevatedViewY =
        self.seatedAt && self.y > 1.2
          ? self.y
          : buildingFloorY > 0.2
            ? buildingFloorY
            : 0;
      const targetFocusY =
        activeScubaDiving || inSubmarineNow || inOceanSwimOrDive
          ? self.y + 0.85
          : elevatedViewY > 0.1
            ? elevatedViewY + 0.85
            : 0.8;
      followYRef.current +=
        (targetFocusY - followYRef.current) * (1 - Math.exp(-10 * dt));

      const isoDist = 21.8 * smoothZoomRef.current;
      const isoHoriz = Math.cos(ISO_FIXED_PITCH) * isoDist;
      const fx = followPosRef.current.x;
      const fy = followYRef.current;
      const fz = followPosRef.current.z;
      camera.position.set(
        fx + Math.sin(isoYawRef.current) * isoHoriz,
        fy + Math.sin(ISO_FIXED_PITCH) * isoDist,
        fz - 0.8 + Math.cos(isoYawRef.current) * isoHoriz
      );
      camera.lookAt(fx, fy, fz - 0.8);
    }

    // 9) Chỉ đồng bộ sang React khi trạng thái rời rạc thực sự thay đổi (0 re-render thừa khi di chuyển/xoay!)
    if (sparksRef.current.length > 0 || hadSparksRef.current) {
      hadSparksRef.current = sparksRef.current.length > 0;
      setRenderSparks([...sparksRef.current]);
    }

    uiSyncTimerRef.current += dt;
    if (uiSyncTimerRef.current >= 0.14) {
      uiSyncTimerRef.current = 0;

      const playersSig = allPlayers
        .map((p) => {
          const swimming =
            !p.seatedAt &&
            (isInsideSwimmingPool(p.x, p.z, p.zone) ||
              (p.zone === "city" &&
                !p.isDriving &&
                !p.isDiving &&
                isPlayerInOceanWater(p.x, p.z, layout.bounds)));
          return `${p.userId}:${p.zone}:${p.seatedAt ?? ""}:${p.emote ?? ""}:${p.speechBubble ?? ""}:${swimming ? 1 : 0}:${p.isDiving ? 1 : 0}:${p.isDriving ? 1 : 0}:${p.vehicleId ?? ""}:${p.heldPropKind ?? ""}:${p.fishingRodTier ?? ""}:${p.passengerOfUserId ?? ""}:${p.petEvolutionTier ?? 1}:${p.avatar.outfitStyle ?? ""}:${p.avatar.shirtColor}:${p.avatar.hairStyle}:${p.avatar.pet}`;
        })
        .join("|");
      if (playersSig !== lastPlayersSigRef.current) {
        lastPlayersSigRef.current = playersSig;
        const snapshot = allPlayers.map((p) => ({ ...p }));
        setRenderPlayers(snapshot);
        onPlayerPositionsTick(snapshot);
      }

      const ballSig = `${soccerBallRef.current.scoreLeft}:${soccerBallRef.current.scoreRight}`;
      if (ballSig !== lastBallSigRef.current) {
        lastBallSigRef.current = ballSig;
        setRenderBall({ ...soccerBallRef.current });
      }
    }

    // Mini-Map góc trái (178px / 108m ≈ 0.61m/px): chỉ cập nhật tối đa ~3 lần/giây khi người chơi dịch chuyển > 0.4m
    minimapSyncTimerRef.current += dt;
    if (minimapSyncTimerRef.current >= 0.34) {
      minimapSyncTimerRef.current = 0;
      let movedEnough =
        Object.keys(lastMinimapCoordsRef.current).length !== allPlayers.length;
      if (!movedEnough) {
        for (const p of allPlayers) {
          const prev = lastMinimapCoordsRef.current[p.userId];
          if (!prev || Math.hypot(p.x - prev.x, p.z - prev.z) > 0.42) {
            movedEnough = true;
            break;
          }
        }
      }
      if (movedEnough) {
        const nextCoords: Record<string, { x: number; z: number }> = {};
        for (const p of allPlayers) {
          nextCoords[p.userId] = { x: p.x, z: p.z };
        }
        lastMinimapCoordsRef.current = nextCoords;
        onPlayerPositionsTick(allPlayers.map((p) => ({ ...p })));
      }
    }

    // Chỉ đồng bộ Xe điện & NPC lên React khi đang MỞ Bản đồ Toàn cảnh [M]!
    if (zone === "city" && expandedMapOpen && onCityEntitiesTick) {
      cityEntitiesSyncTimerRef.current += dt;
      if (cityEntitiesSyncTimerRef.current >= 0.25) {
        cityEntitiesSyncTimerRef.current = 0;
        onCityEntitiesTick({
          shuttles: shuttlesRef.current.map((s) => ({ ...s })),
          npcs: [...npcPositionsRef.current],
        });
      }
    }

    hintTimerRef.current += dt;
    if (hintTimerRef.current >= 0.16) {
      hintTimerRef.current = 0;
      let nextHint = findNearestInteractable(self, layout, 2.6, {
        openDoors,
        elapsedSec: clock.getElapsedTime(),
        shuttles: shuttlesRef.current,
        grabbables: activeGrabbablesRef.current,
        npcLivePositions: npcPositionsRef.current,
      });

      const considerHint = (candidate: InteractableHint) => {
        if (!nextHint || candidate.distance < nextHint.distance) {
          nextHint = candidate;
        }
      };

      // Tủ Server đang quá nhiệt trong game Giải Cứu Trạm Server
      if (
        zone === "arena" &&
        roomState.activeGame?.kind === "server_rescue" &&
        roomState.activeGame.status === "active"
      ) {
        for (const rack of roomState.activeGame.racks) {
          if (!rack.overheating) continue;
          const d = Math.hypot(self.x - rack.x, self.z - rack.z);
          if (d <= 2.4) {
            considerHint({
              kind: "server_rack",
              id: rack.id,
              label: `🛠️ Vá ${rack.label}`,
              distance: d,
            });
          }
        }
      }

      if (zone === "city") {
        // 1) Xin ngồi chung Xe / Du thuyền / Trực thăng của bạn cùng lớp
        if (!passengerOfUserId && !activeDriving) {
          for (const other of Object.values(remotes)) {
            if (other.zone !== "city" || !other.isDriving || !other.vehicleId) {
              continue;
            }
            const cap = getCraftPassengerCapacity(other.vehicleId);
            if (cap <= 0) continue;
            const d = Math.hypot(self.x - other.x, self.z - other.z);
            if (d <= 3.8) {
              const craftMeta =
                CITY_FLEET_BY_ID[other.vehicleId as CityFleetCraftId];
              considerHint({
                kind: "co_ride_vehicle",
                id: other.userId,
                label: `${craftMeta?.emoji ?? "🚗"} Đi cùng ${other.fullName}`,
                distance: d,
              });
            }
          }
        }

        // 2) Bắt & Fix Quái Vật Bug đang lẩn trốn ngoài phố
        if (bugHunt) {
          for (const bug of bugHunt.bugs) {
            if (bug.caughtByName) continue;
            const d = Math.hypot(self.x - bug.x, self.z - bug.z);
            if (d <= 2.8) {
              considerHint({
                kind: "bug_monster",
                id: bug.id,
                label: `🐛 Bắt ${bug.name}`,
                distance: d,
              });
            }
          }
        }

        // 3) Cổng Xuất Phát Chặng Đua F1 & Đua Ca Nô 360°
        for (const track of Object.values(GRAND_PRIX_TRACKS)) {
          const d = Math.hypot(
            self.x - track.startGate.x,
            self.z - track.startGate.z
          );
          if (d <= 5.8) {
            considerHint({
              kind: "grand_prix_gate",
              id: track.id,
              label: `${track.emoji} ${track.domain === "sea" ? "Đua Ca nô" : "Đua F1"}`,
              distance: d * 0.5,
            });
          }
        }

        // 4) Điểm Câu Cá Cầu Cảng hoặc Câu Cá từ trên Tàu/Du thuyền ngoài biển
        for (const pier of CITY_FISHING_PIERS) {
          const d = Math.hypot(self.x - pier.x, self.z - pier.z);
          if (d <= 3.4) {
            considerHint({
              kind: "fishing_spot",
              id: pier.id,
              label: "🎣 Câu cá",
              distance: d,
            });
          }
        }
        if (
          activeDriving &&
          activeCraftDomain === "sea" &&
          Math.hypot(self.vx, self.vz) < 1.5
        ) {
          considerHint({
            kind: "fishing_spot",
            id: "boat-sea-fishing",
            label: "🎣 Câu cá",
            distance: 2.1,
          });
        }

        // 5) 3 Đảo Kho Báu Bí Mật Ngoài Khơi 360°
        for (const isl of SECRET_OFFSHORE_ISLANDS) {
          const d = Math.hypot(self.x - isl.x, self.z - isl.z);
          if (d <= isl.radius + 4.5) {
            considerHint({
              kind: "secret_island",
              id: isl.id,
              label: `${isl.emoji} Mở kho báu`,
              distance: Math.max(0.8, d - isl.radius + 1.5),
            });
          }
        }

        // 5b) 6 Quần Đảo Hoàng Sa · Trường Sa · Nhà Giàn DK1 & Hải Đảo Việt Nam
        for (const arch of VIETNAM_SEA_ARCHIPELAGOS) {
          const d = Math.hypot(self.x - arch.x, self.z - arch.z);
          if (d <= arch.beachRadius + 4.5) {
            considerHint({
              kind: "vietnam_archipelago",
              id: arch.id,
              label: `${arch.emoji} Chào cờ ${arch.shortName}`,
              distance: Math.max(0.6, (d - 2.0) * 0.45),
            });
          }
        }

        // 5c) 3 Xe Hàng Rong Di Động đạp / đẩy quanh các đại lộ (Bánh mì, Kem dạo, Cá viên chiên)
        const elapsedNow = clock.getElapsedTime();
        for (const vendor of ROAMING_STREET_VENDORS) {
          const vPose = computeRoamingVendorTransformAtTime(vendor, elapsedNow);
          const d = Math.hypot(self.x - vPose.x, self.z - vPose.z);
          if (d <= 3.6) {
            considerHint({
              kind: "roaming_vendor",
              id: vendor.id,
              label: `${vendor.emoji} ${vendor.name}`,
              distance: d * 0.55,
            });
          }
        }

        // 6) 4 Bục Nhạc Cụ Sân Khấu Ban Nhạc Lớp
        for (const inst of JAM_INSTRUMENTS) {
          const px = JAM_STAGE_CENTER.x + inst.offsetX;
          const pz = JAM_STAGE_CENTER.z + inst.offsetZ;
          const d = Math.hypot(self.x - px, self.z - pz);
          if (d <= 2.2) {
            considerHint({
              kind: "jam_stage_pad",
              id: inst.id,
              label: `${inst.emoji} Chơi ${inst.name}`,
              distance: d,
            });
          }
        }

        // 7) Ước nguyện dưới Mưa Sao Băng!
        if (roomState.weather === "meteor_shower" && !hasStarlightWish) {
          considerHint({
            kind: "meteor_wish",
            id: "meteor-wish",
            label: "🌠 Ước nguyện (+30 Xu)",
            distance: 2.5,
          });
        }

        // 8) Khám phá Đáy Đại Dương: Thu thập 8 Cổ Vật & Quét Ảnh 6 Sinh Vật Khổng Lồ khi đang Lặn Biển / Tàu Ngầm!
        if (activeScubaDiving || inSubmarineNow) {
          for (const relic of UNDERWATER_RELICS) {
            const d = Math.hypot(self.x - relic.x, self.z - relic.z);
            if (d <= 4.6) {
              considerHint({
                kind: "underwater_relic",
                id: relic.id,
                label: `${relic.emoji} Nhặt ${relic.name}`,
                distance: d * 0.45,
              });
            }
          }
          for (const mega of UNDERWATER_MEGAFAUNA) {
            const livePos = liveMegafaunaRef.current[mega.id] ?? {
              x: mega.homeX,
              y: -6,
              z: mega.homeZ,
            };
            const d = Math.hypot(self.x - livePos.x, self.z - livePos.z);
            if (d <= 8.8) {
              considerHint({
                kind: "underwater_megafauna",
                id: mega.id,
                label: `📸 Chụp ${mega.name}`,
                distance: d * 0.4,
              });
            }
          }
        }
      }

      const hintSig = nextHint
        ? `${nextHint.kind}:${nextHint.id}:${nextHint.label}`
        : "";
      if (hintSig !== lastHintSigRef.current) {
        lastHintSigRef.current = hintSig;
        onNearestInteractable(nextHint);
      }
    }
  });

  const presentedProject: ClassroomProjectItem | null =
    roomState.presentationProjectId
      ? roomData.projects.find((p) => p.id === roomState.presentationProjectId) ??
        null
      : null;

  const presenterName =
    roomState.presenterUserId
      ? renderPlayers.find((p) => p.userId === roomState.presenterUserId)
          ?.fullName ??
        roomData.roster.find((r) => r.userId === roomState.presenterUserId)
          ?.fullName ??
        null
      : null;

  const visiblePlayers = renderPlayers.filter((p) => p.zone === zone);

  const selfShoreRenderEval =
    zone === "city"
      ? evaluateOceanSurfaceAndShore({
          x: selfPlayerRef.current.x,
          z: selfPlayerRef.current.z,
          islandBounds: layout.bounds,
          isDiving,
        })
      : null;

  const selfInUnderwaterView =
    zone === "city" &&
    (Boolean(selfShoreRenderEval?.inDeepScuba && !isDriving) ||
      (isDriving && vehicleId === "nautilus_sub") ||
      Boolean(
        passengerOfUserId &&
          remotePlayersRef.current[passengerOfUserId]?.vehicleId ===
            "nautilus_sub"
      ));

  return (
    <>
      <ClassroomEnvironment
        zone={zone}
        classCode={roomData.classCode}
        courseCode={roomData.courseCode}
        courseName={roomData.courseName}
        trackKey={roomData.trackKey}
        mapTheme={roomState.mapTheme}
        timeOfDay={roomState.timeOfDay}
        roomMode={roomState.mode}
        layout={layout}
        onlineCount={renderPlayers.length}
        totalCount={roomData.roster.length}
        activeGame={zone === "arena" ? roomState.activeGame : null}
        presenterName={presenterName}
        presentedProject={presentedProject}
        whiteboardStrokes={whiteboardStrokes}
        soccerBall={renderBall}
        lofiPlaying={lofiPlaying}
        shadowsEnabled={graphicsQuality !== "low"}
        graphicsQuality={graphicsQuality}
        isUnderwaterView={selfInUnderwaterView}
        arcadeChampionLabel={arcadeChampionLabel}
        openDoors={openDoors}
        collectedCrystals={collectedCrystals}
        shuttlesRef={shuttlesRef}
        npcPositionsRef={npcPositionsRef}
        selfPosRef={selfPosRef}
        grabbableProps={grabbableProps}
        grabbablesRef={activeGrabbablesRef}
        draggingPropIdRef={draggingPropIdRef}
        onFloorClick={handleFloorClick}
        onOpenProject={onOpenProject}
        onOpenWhiteboard={onOpenWhiteboard}
        onOpenDeskIde={onOpenDeskIde}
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

      {zone === "city" && (
        <>
          <CityGrandPrix3D
            activeRace={grandPrixRace}
            selfNextCheckpointIndex={
              grandPrixRace?.racers[roomData.currentUser.userId]
                ?.nextCheckpointIndex ?? null
            }
            onInteractGate={onGrandPrixGateInteract}
          />
          <CityPedagogy3D
            droneShows={droneShows}
            bugHunt={bugHunt}
            onCatchBug={onCatchBugMonster}
          />
          <CityWorldLife3D
            weather={roomState.weather ?? "clear"}
            selfPosRef={selfPosRef}
            claimedIslandIds={claimedIslandIds}
            onOpenFishing={onOpenFishing}
            onClaimIsland={onClaimSecretIsland}
          />
          <OceanFishingCast3D
            selfPosRef={selfPlayerRef}
            activeCast={activeFishingCast}
            onOpenShopAtHarbor={onOpenHarborTackleShop}
          />
          <CityJamStage3D
            lastPulseByInstrument={jamPulses}
            onSelectInstrument={onSelectJamInstrument}
          />
          {onOpenElevator && onOpenIndoorStore && (
            <CityBuildingsAndRealism3D
              shadowsEnabled={getGraphicsPresetConfig(graphicsQuality).shadows}
              selfPosRef={selfPosRef}
              onFloorClick={handleFloorClick}
              onOpenElevator={onOpenElevator}
              onOpenIndoorStore={onOpenIndoorStore}
            />
          )}
          {onOpenFoodStallMenu && onOpenRoamingVendorMenu && (
            <CityStreetFood3D
              onFloorClick={handleFloorClick}
              onOpenStallMenu={onOpenFoodStallMenu}
              onOpenVendorMenu={onOpenRoamingVendorMenu}
            />
          )}
          <VietnamArchipelagos3D
            visitedArchipelagoIds={visitedArchipelagoIds}
            onGroundClick={handleFloorClick}
            onVisitArchipelago={onVisitVietnamArchipelago}
          />
          <OceanUnderwater3D
            islandWidth={layout.bounds.maxX - layout.bounds.minX}
            islandDepth={layout.bounds.maxZ - layout.bounds.minZ}
            isUnderwaterView={selfInUnderwaterView}
            collectedRelicIds={collectedRelicIds}
            scannedMegafaunaIds={scannedMegafaunaIds}
            liveMegafaunaRef={liveMegafaunaRef}
            onSeabedClick={handleFloorClick}
            onCollectRelic={onCollectUnderwaterRelic}
            onScanMegafauna={onScanUnderwaterMegafauna}
          />
        </>
      )}

      <MiniGameObjects3D
        zone={zone}
        activeGame={zone === "arena" ? roomState.activeGame : null}
        randomGroups={roomState.randomGroups}
        groupCount={roomState.groupCount}
        soccerBall={renderBall}
        soccerBallRef={soccerBallRef}
        sparks={renderSparks}
        fireworksAt={roomState.fireworksAt}
        clickTarget={clickTarget}
      />

      {visiblePlayers.map((player) => {
        const isSelf = player.userId === roomData.currentUser.userId;
        const isMoving = Math.hypot(player.vx, player.vz) > 0.25;
        const isSpotlighted =
          roomState.spotlightUserId === player.userId ||
          (roomState.mode === "demo_day" &&
            roomState.presenterUserId === player.userId);

        let teamRingHex: string | null = null;
        let carryingFlagHex: string | null = null;
        if (
          zone === "arena" &&
          (roomState.activeGame?.kind === "turf_war" ||
            roomState.activeGame?.kind === "capture_flag")
        ) {
          const side = roomState.activeGame.teamByUser[player.userId];
          if (side) teamRingHex = TEAM_META[side].hex;
          if (roomState.activeGame.kind === "capture_flag") {
            if (roomState.activeGame.flags.blue.carrierId === player.userId) {
              carryingFlagHex = TEAM_META.blue.hex;
            } else if (
              roomState.activeGame.flags.orange.carrierId === player.userId
            ) {
              carryingFlagHex = TEAM_META.orange.hex;
            }
          }
        }

        const playerInPool =
          !player.seatedAt && isInsideSwimmingPool(player.x, player.z, zone);
        const playerDriving = isSelf
          ? isDriving && zone === "city" && !player.seatedAt && !playerInPool
          : Boolean(player.isDriving) &&
            zone === "city" &&
            !player.seatedAt &&
            !playerInPool;
        const playerDiving = isSelf
          ? Boolean(
              zone === "city" &&
                !playerDriving &&
                !player.seatedAt &&
                selfShoreRenderEval?.inDeepScuba
            )
          : Boolean(player.isDiving && zone === "city" && !playerDriving);
        const playerInOceanSurfaceSwim =
          zone === "city" &&
          !player.seatedAt &&
          !playerDriving &&
          !playerDiving &&
          isPlayerInOceanWater(player.x, player.z, layout.bounds);
        const playerVehicleId: CityFleetCraftId = isSelf
          ? vehicleId
          : ((player.vehicleId as CityFleetCraftId | null) ?? "convertible");
        const playerHeldProp: GrabbablePropKind | null = isSelf
          ? heldPropKind
          : ((player.heldPropKind as GrabbablePropKind | null) ?? null);
        const playerFishingRodTier: number | null = isSelf
          ? fishingRodTier
          : (player.fishingRodTier ?? null);
        const playerPetTier: 1 | 2 | 3 = isSelf
          ? petEvolutionTier
          : (player.petEvolutionTier ?? 1);
        const playerPetGreeting = hasNearbyFriendPet(
          player.userId,
          player.avatar.pet,
          player,
          visiblePlayers
        );

        return (
          <ClassroomAvatar
            key={player.userId}
            userId={player.userId}
            fullName={player.fullName}
            role={player.role}
            avatar={player.avatar}
            badgeTitle={player.badgeTitle}
            x={player.x}
            y={player.y}
            z={player.z}
            yaw={player.yaw}
            isMoving={isMoving}
            isRunning={player.isRunning}
            isJumping={player.isJumping}
            isDashing={player.isDashing}
            isSeated={Boolean(player.seatedAt) || Boolean(player.passengerOfUserId)}
            isSwimming={playerInPool || playerInOceanSurfaceSwim}
            isDiving={playerDiving}
            isDriving={playerDriving}
            vehicleId={playerVehicleId}
            heldPropKind={playerHeldProp}
            fishingRodTier={playerFishingRodTier}
            petEvolutionTier={playerPetTier}
            petGreeting={playerPetGreeting}
            hasStarlightWish={isSelf && hasStarlightWish}
            emote={player.emote}
            speechBubble={player.speechBubble}
            isSpotlighted={isSpotlighted}
            isSelf={isSelf}
            teamRingHex={teamRingHex}
            carryingFlagHex={carryingFlagHex}
            hideLabels={roomState.photoBoothCountdown !== null}
            onSelect={() => onSelectPlayer(player.userId)}
            getLivePlayer={() =>
              isSelf
                ? selfPlayerRef.current
                : remotePlayersRef.current[player.userId]
            }
          />
        );
      })}
    </>
  );
}

export function ClassroomCanvas(props: ClassroomWorldInnerProps) {
  const preset = getGraphicsPresetConfig(props.graphicsQuality);

  return (
    <Canvas
      shadows={preset.shadows}
      dpr={preset.dpr}
      camera={{ position: [0, 15, 15], fov: 44, near: 0.6, far: 650 }}
      gl={{
        antialias: props.graphicsQuality !== "low",
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: preset.toneMappingExposure,
      }}
      onCreated={() => {
        window.requestAnimationFrame(() => {
          props.onSceneReady?.();
        });
      }}
      className="h-full w-full"
    >
      <ClassroomWorldInner {...props} />
      <CinematicPostFX3D
        graphicsQuality={props.graphicsQuality}
        timeOfDay={props.roomState.timeOfDay}
      />
    </Canvas>
  );
}
