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
  CITY_KNOWLEDGE_CRYSTALS,
  CITY_VEHICLE_BY_ID,
  getActiveDoorColliders,
  type CityDoorId,
  type CityVehicleId,
} from "@/lib/classroom3d/city-life";
import { getGraphicsPresetConfig } from "@/lib/classroom3d/graphics-preset";
import {
  CITY_LANDMARKS,
  PHOTO_BOOTH_CENTER,
  type ClassroomLayout,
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
import { ClassroomEnvironment } from "./classroom-environment";
import { MiniGameObjects3D } from "./minigame-objects-3d";

export interface SceneCommandApi {
  teleportSelf: (
    x: number,
    z: number,
    yaw?: number,
    seatId?: string | null,
    nextZone?: RoomZone
  ) => void;
  sitAtNearestOrSeat: (seatId?: string) => void;
  standUp: () => void;
  fireSpark: () => void;
  triggerDash: () => void;
  captureSnapshotPng: () => string | null;
}

interface ClassroomWorldInnerProps {
  roomData: ClassroomRoomData;
  zone: RoomZone;
  layout: ClassroomLayout;
  roomState: RoomState;
  cameraMode: CameraMode;
  graphicsQuality: GraphicsQuality;
  tvMode: boolean;
  isDriving?: boolean;
  vehicleId?: CityVehicleId;
  openDoors?: Partial<Record<CityDoorId, boolean>>;
  collectedCrystals?: string[];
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
  onCollectCrystal?: (crystalId: string) => void;
  onSwimmingStarted?: () => void;
  onCodeFreezeCaught: () => void;
  onCodeFreezeFinish: () => void;
  onGoalScored: (kickerName: string) => void;
  onPlayerPositionsTick: (players: PlayerState[]) => void;
  onSelectPlayer: (userId: string) => void;
  onSceneReady?: () => void;
}

function ClassroomWorldInner({
  roomData,
  zone,
  layout,
  roomState,
  cameraMode,
  graphicsQuality,
  tvMode,
  isDriving = false,
  vehicleId = "convertible",
  openDoors = {},
  collectedCrystals = [],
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
  onCollectCrystal,
  onSwimmingStarted,
  onCodeFreezeCaught,
  onCodeFreezeFinish,
  onGoalScored,
  onPlayerPositionsTick,
  onSelectPlayer,
}: ClassroomWorldInnerProps) {
  const { camera, gl } = useThree();
  const keysRef = useRef<Set<string>>(new Set());
  const syncRef = useRef(new WaypointSyncController(300));

  // Camera state (mặc định Isometric mượt có zoom cuộn; chế độ Thứ 3 xoay tự do cả chuột trái/phải!)
  const orbitYawRef = useRef(0);
  const orbitPitchRef = useRef(0.48);
  const zoomFactorRef = useRef(1.0);
  const draggingRef = useRef(false);
  const pointerDownPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragDistanceRef = useRef(0);
  const lastMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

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
      self.y = 0;
    }
    dashDirRef.current = {
      x: Math.sin(self.yaw),
      z: Math.cos(self.yaw),
    };
    dashUntilRef.current = now + 210;
    dashCooldownRef.current = now + 1150;
    self.isDashing = true;
    classroomAudio.play("turbo");
  }, [inputBlocked, roomState.mode, roomState.presenterUserId, selfPlayerRef]);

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
          self.y = 0;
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
  ]);

  // Chuột: kéo trái (ở góc thứ 3) hoặc kéo phải để xoay camera 360°, cuộn để zoom mượt
  useEffect(() => {
    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
      dragDistanceRef.current = 0;
      if (e.button === 2 || e.button === 1 || (e.button === 0 && cameraMode === "third_person")) {
        draggingRef.current = true;
        lastMouseRef.current = { x: e.clientX, y: e.clientY };
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const dx = e.clientX - lastMouseRef.current.x;
      const dy = e.clientY - lastMouseRef.current.y;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      dragDistanceRef.current += Math.hypot(dx, dy);
      if (dragDistanceRef.current > 4) {
        orbitYawRef.current -= dx * 0.0065;
        orbitPitchRef.current = Math.max(
          0.18,
          Math.min(1.05, orbitPitchRef.current + dy * 0.005)
        );
      }
    };
    const onPointerUp = () => {
      draggingRef.current = false;
    };
    const onWheel = (e: WheelEvent) => {
      zoomFactorRef.current = Math.max(
        0.65,
        Math.min(1.45, zoomFactorRef.current + e.deltaY * 0.0007)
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
  }, [cameraMode, gl]);

  // API điều khiển tức thì cho HUD & chuyển phòng
  useEffect(() => {
    commandApiRef.current = {
      teleportSelf: (x, z, yaw, seatId = null, nextZone) => {
        const self = selfPlayerRef.current;
        if (nextZone) self.zone = nextZone;
        self.x = x;
        self.z = z;
        self.y = 0;
        if (typeof yaw === "number") self.yaw = yaw;
        self.targetX = null;
        self.targetZ = null;
        self.vx = 0;
        self.vz = 0;
        curVelRef.current = { x: 0, z: 0 };
        self.seatedAt = seatId;
        self.isJumping = false;
        self.isDashing = false;
        jumpsUsedRef.current = 0;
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
        curVelRef.current = { x: 0, z: 0 };
        setClickTarget(null);
      },
      standUp: () => {
        const self = selfPlayerRef.current;
        self.seatedAt = null;
        self.y = 0;
      },
      fireSpark: fireSparkNow,
      triggerDash: triggerDashNow,
      captureSnapshotPng: () => {
        try {
          return gl.domElement.toDataURL("image/png");
        } catch {
          return null;
        }
      },
    };
  }, [
    commandApiRef,
    fireSparkNow,
    gl,
    layout.seats,
    onEmitMove,
    selfPlayerRef,
    triggerDashNow,
  ]);

  const handleFloorClick = useCallback(
    (point: THREE.Vector3) => {
      if (inputBlocked) return;
      // Nếu vừa kéo chuột xoay camera (> 6px), KHÔNG hiểu nhầm thành Click-to-Move!
      if (dragDistanceRef.current > 6) return;

      const self = selfPlayerRef.current;
      const lockedToDesk =
        self.role === "student" &&
        (roomState.mode === "focus_code" ||
          (roomState.mode === "demo_day" &&
            roomState.presenterUserId !== self.userId));
      if (lockedToDesk) return;

      self.seatedAt = null;
      self.targetX = point.x;
      self.targetZ = point.z;
      setClickTarget({ x: point.x, z: point.z });
    },
    [inputBlocked, roomState.mode, roomState.presenterUserId, selfPlayerRef]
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
    const activeVehicleSpeed = CITY_VEHICLE_BY_ID[vehicleId]?.speed ?? 12.2;

    const targetSpeed = isDashing
      ? 15.2
      : activeDriving
        ? activeVehicleSpeed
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
      if (self.seatedAt) {
        self.seatedAt = null;
        self.y = 0;
      }
      setClickTarget(null);

      // Ở Isometric: W luôn đi lên (-Z), D luôn sang phải (+X) — siêu trực quan!
      const baseAngle = cameraMode === "isometric" ? 0 : orbitYawRef.current;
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
      const dx = self.targetX - self.x;
      const dz = self.targetZ - self.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.28) {
        self.targetX = null;
        self.targetZ = null;
        setClickTarget(null);
      } else {
        const approachSpeed = Math.min(targetSpeed, dist * 7.5);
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

    const activeColliders =
      self.y > 0.9
        ? []
        : zone === "city"
          ? [...layout.colliders, ...getActiveDoorColliders(openDoors)]
          : layout.colliders;
    if (Math.hypot(curVelRef.current.x, curVelRef.current.z) > 0.01 && !lockedToDesk) {
      const resolved = resolveCollision(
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
        self.yaw += shortestAngleDelta(self.yaw, targetYaw) * Math.min(1, dt * 16);
      }
    } else {
      self.vx = 0;
      self.vz = 0;
      self.isRunning = false;
    }

    // 2) Bệ phóng Nhảy Cao (Sân chơi, Hồ bơi & Đấu trường) + Chìm nước Hồ Bơi + Trọng lực
    const targetFloorY =
      !self.seatedAt && isInsideSwimmingPool(self.x, self.z, zone) ? -0.46 : 0;

    if (!lockedToDesk && self.y <= targetFloorY + 0.16 && now > jumpPadCooldownRef.current) {
      const pad = findActiveJumpPad(self.x, self.z, zone);
      if (pad) {
        verticalVelRef.current = pad.launchVy;
        jumpsUsedRef.current = 1;
        self.isJumping = true;
        jumpPadCooldownRef.current = now + 700;
        classroomAudio.play("jump_pad");
      }
    }

    if (self.isJumping || self.y > targetFloorY) {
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
        self.y = Math.min(targetFloorY, self.y + dt * 4.5);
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

    // 3) Gửi Waypoint/Delta sync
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
    }

    // 8) Camera Isometric mặc định kiểu Fall Guys / Animal Crossing — siêu thoáng, không che tường!
    const camPos = new THREE.Vector3();
    const camLook = new THREE.Vector3();
    const zoom = zoomFactorRef.current;

    if (
      roomState.photoBoothCountdown !== null &&
      (zone === "playground" || zone === "city")
    ) {
      const pb = zone === "city" ? CITY_LANDMARKS.photoBooth : PHOTO_BOOTH_CENTER;
      camPos.set(pb.x, 2.5, pb.z + 6.4);
      camLook.set(pb.x, 1.55, pb.z - 1.2);
    } else if (tvMode) {
      camPos.set(
        zone === "city" ? -24.0 : 0,
        15.5,
        zone === "city" ? -12.0 : 16.5
      );
      camLook.set(
        zone === "city" ? -24.0 : 0,
        1.2,
        zone === "city" ? -28.0 : -1.8
      );
    } else if (focusUserId) {
      const targetPlayer = sameZonePlayers.find((p) => p.userId === focusUserId);
      if (targetPlayer) {
        camPos.set(
          targetPlayer.x + 3.4,
          targetPlayer.y + 4.4,
          targetPlayer.z + 5.2
        );
        camLook.set(targetPlayer.x, targetPlayer.y + 1.1, targetPlayer.z);
      }
    } else if (cameraMode === "first_person") {
      camPos.set(self.x, self.y + (self.seatedAt ? 1.28 : 1.52), self.z);
      camLook.set(
        self.x + Math.sin(self.yaw) * 4,
        self.y + 1.4,
        self.z + Math.cos(self.yaw) * 4
      );
    } else if (cameraMode === "third_person") {
      const dist = 9.2 * zoom;
      const pitch = orbitPitchRef.current;
      const yaw = orbitYawRef.current;
      const horiz = Math.cos(pitch) * dist;
      camPos.set(
        self.x + Math.sin(yaw) * horiz,
        self.y + 1.8 + Math.sin(pitch) * dist,
        self.z + Math.cos(yaw) * horiz
      );
      camLook.set(self.x, self.y + 1.2, self.z);
    } else {
      // ISOMETRIC 3D MẶC ĐỊNH: trong Thành phố rộng lớn thì bám mượt 1:1 theo nhân vật khắp 6 Khu Phố!
      const followScale = zone === "city" ? 1.0 : 0.58;
      const focusX = self.x * followScale;
      const focusZ = self.z * followScale;
      camPos.set(focusX, 15.8 * zoom, focusZ + 15.0 * zoom);
      camLook.set(focusX, 0.8, focusZ - 0.8);
    }

    camera.position.lerp(camPos, Math.min(1, dt * 8.0));
    camera.lookAt(camLook);

    // 9) Đẩy snapshot cho React render
    uiSyncTimerRef.current += dt;
    if (uiSyncTimerRef.current >= 0.032) {
      uiSyncTimerRef.current = 0;
      setRenderPlayers(allPlayers.map((p) => ({ ...p })));
      setRenderBall({ ...soccerBallRef.current });
      setRenderSparks([...sparksRef.current]);
      onPlayerPositionsTick(allPlayers);
    }

    hintTimerRef.current += dt;
    if (hintTimerRef.current >= 0.15) {
      hintTimerRef.current = 0;
      onNearestInteractable(
        findNearestInteractable(self, layout, 2.6, {
          openDoors,
          elapsedSec: clock.getElapsedTime(),
        })
      );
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
        arcadeChampionLabel={arcadeChampionLabel}
        openDoors={openDoors}
        collectedCrystals={collectedCrystals}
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
      />

      <MiniGameObjects3D
        zone={zone}
        activeGame={zone === "arena" ? roomState.activeGame : null}
        randomGroups={roomState.randomGroups}
        groupCount={roomState.groupCount}
        soccerBall={renderBall}
        sparks={renderSparks}
        fireworksAt={roomState.fireworksAt}
        clickTarget={clickTarget}
      />

      {visiblePlayers.map((player) => {
        const isSelf = player.userId === roomData.currentUser.userId;
        if (
          isSelf &&
          cameraMode === "first_person" &&
          !tvMode &&
          roomState.photoBoothCountdown === null
        ) {
          return null;
        }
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
            isSeated={Boolean(player.seatedAt)}
            isSwimming={
              !player.seatedAt && isInsideSwimmingPool(player.x, player.z, zone)
            }
            isDriving={
              isSelf &&
              isDriving &&
              zone === "city" &&
              !player.seatedAt &&
              !isInsideSwimmingPool(player.x, player.z, zone)
            }
            vehicleId={vehicleId}
            emote={player.emote}
            speechBubble={player.speechBubble}
            isSpotlighted={isSpotlighted}
            isSelf={isSelf}
            teamRingHex={teamRingHex}
            carryingFlagHex={carryingFlagHex}
            hideLabels={roomState.photoBoothCountdown !== null}
            onSelect={() => onSelectPlayer(player.userId)}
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
      camera={{ position: [0, 15, 15], fov: 44, near: 0.6, far: 380 }}
      gl={{
        antialias: props.graphicsQuality !== "low",
        preserveDrawingBuffer: true,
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
    </Canvas>
  );
}
