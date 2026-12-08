"use client";

import {
  ArrowLeft,
  Camera,
  Car,
  ChevronUp,
  Code2,
  Compass,
  Eye,
  Gamepad2,
  HelpCircle,
  LayoutGrid,
  Lock,
  MessageCircle,
  Monitor,
  Music,
  Palette,
  PenTool,
  School,
  Send,
  Settings2,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Sun,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { generateClassroomQuizAction } from "@/lib/actions/classroom3d";
import {
  ARCADE_MACHINE_BY_ID,
  getArcadeMachineBySeatId,
  type ArcadeMachineId,
} from "@/lib/classroom3d/arcade-machines";
import { classroomAudio } from "@/lib/classroom3d/audio";
import { defaultAvatarForUser, sanitizeAvatarConfig } from "@/lib/classroom3d/avatar";
import {
  CITY_BUS_STOPS,
  CITY_DOOR_BY_ID,
  CITY_KNOWLEDGE_CRYSTALS,
  CITY_NPC_PEDESTRIANS,
  CITY_VEHICLE_BY_ID,
  createInitialCityPassport,
  recordCityQuestStep,
  type CityDoorId,
  type CityNpcPedestrian,
  type CityPassportState,
  type CityQuestId,
  type CityVehicleId,
  type NpcQuizQuestion,
} from "@/lib/classroom3d/city-life";
import {
  DESK_STATIONS,
  getDeskNumberFromSeatId,
  getDeskStationBySeatId,
} from "@/lib/classroom3d/desk-stations";
import { getSeatActivity } from "@/lib/classroom3d/seat-activities";
import {
  EMOTE_BY_ID,
  EMOTE_LIST,
  MAP_THEME_OPTIONS,
  QUICK_PHRASES,
} from "@/lib/classroom3d/emotes";
import {
  getGraphicsPresetConfig,
  nextGraphicsQuality,
} from "@/lib/classroom3d/graphics-preset";
import {
  CITY_DISTRICTS,
  CITY_LANDMARKS,
  PODIUM_SPOT_POS,
  ZONE_BOUNDS,
  assignFocusSeatForUser,
  buildZoneLayout,
  computeGatherPositionForUser,
  computePhotoFormationForUser,
  getActiveSoccerBounds,
  getCityDistrictSpawnPoint,
  getZoneSpawnPoint,
  sortRosterIds,
} from "@/lib/classroom3d/layout";
import {
  PVP_GAME_MODES,
  computeOverallSessionChampions,
  upsertSessionScore,
  type ArcadeScoreEntry,
  type PvpGameKind,
  type PvpPacket,
  type SessionLeaderboardMap,
} from "@/lib/classroom3d/live-arcade-pvp";
import {
  TEAM_META,
  advanceLavaRound,
  applyBossDamage,
  applyCaptureFlagEvent,
  applyGemClaim,
  applyTurfPaint,
  assignRandomTeams,
  createBossRaidState,
  createCaptureFlagState,
  createGemRushState,
  createInitialSoccerBall,
  createLavaFloorState,
  createTurfWarState,
  scoreQuizRound,
} from "@/lib/classroom3d/minigames";
import {
  type FlagActionPacket,
  type MovePacket,
  type PresencePayload,
  SupabaseClassroomTransport,
} from "@/lib/classroom3d/transport";
import type {
  AvatarConfig,
  CameraMode,
  CityDistrictId,
  ClassroomProjectItem,
  ClassroomRoomData,
  EmoteId,
  GemEntity,
  GraphicsQuality,
  InteractableHint,
  MapThemeId,
  PlayerState,
  RoomMode,
  RoomState,
  RoomZone,
  SoccerBallState,
  SparkProjectile,
  TeamSide,
  TimeOfDay,
  WhiteboardStroke,
} from "@/lib/classroom3d/types";
import {
  EDUCATIONAL_MODERATION_WARNING,
  checkEducationalContent,
} from "@/lib/content-moderation";

import { ClassroomCanvas, type SceneCommandApi } from "./classroom-scene";
import { Room3DLoadingScreen } from "./room-3d-loading-screen";
import { ArcadeMachineDialog } from "./hud/arcade-machine-dialog";
import { AvatarStudioDialog } from "./hud/avatar-studio-dialog";
import {
  CityNpcQuizDialog,
  CityPassportDialog,
} from "./hud/city-game-dialogs";
import { DeskStationDialog } from "./hud/desk-station-dialog";
import { ExpoProjectDialog } from "./hud/expo-project-dialog";
import { HelpGuideDialog } from "./hud/help-guide-dialog";
import { MiniGameOverlay } from "./hud/minigame-overlay";
import {
  PvpDuelDialog,
  createInitialPvpMatch,
  type ActivePvpMatch,
} from "./hud/pvp-duel-dialog";
import { SeatActivityDialog } from "./hud/seat-activity-dialog";
import { Soccer357Dialog } from "./hud/soccer-357-dialog";
import { TeacherCommandBar } from "./hud/teacher-command-bar";
import { VSCodeIdeDialog } from "./hud/vscode-ide-dialog";
import { WhiteboardDialog } from "./hud/whiteboard-dialog";

function createInitialRoomState(): RoomState {
  return {
    mode: "free",
    mapTheme: "studio",
    timeOfDay: "morning",
    freeChatEnabled: true,
    spotlightUserId: null,
    spotlightSpinningUntil: 0,
    presenterUserId: null,
    presentationProjectId: null,
    randomGroups: null,
    groupCount: 3,
    activeGame: null,
    photoBoothCountdown: null,
    photoBoothCapturedAt: 0,
    bellPulseAt: 0,
    fireworksAt: 0,
    gatherPulseAt: 0,
    updatedAt: Date.now(),
  };
}

const ZONE_META: Record<
  RoomZone,
  { emoji: string; label: string; short: string; desc: string }
> = {
  city: {
    emoji: "🏙️",
    label: "Thành phố Học viện CodeLuma",
    short: "Thành phố",
    desc: "6 Khu phố liên hoàn · Đại lộ lái xe [V] · Học viện · Game · Công viên · Sân bóng · Hồ bơi",
  },
  classroom: {
    emoji: "🏫",
    label: "Phòng học Studio",
    short: "Lớp học",
    desc: "16 máy tính · Bảng trắng · VS Code",
  },
  arcade: {
    emoji: "🕹️",
    label: "Phòng Game Arcade & Esports",
    short: "Phòng Game",
    desc: "8 máy thùng 3D · Gắp thú · Đua xe · Bảng vàng",
  },
  walking_park: {
    emoji: "🌳",
    label: "Công viên Dạo bộ & Picnic",
    short: "Công viên",
    desc: "Đài phun nước · Đàn Guitar · Xe kem · Xích đu",
  },
  swimming_pool: {
    emoji: "🏊",
    label: "Hồ bơi Resort & Cầu trượt",
    short: "Hồ bơi",
    desc: "Bơi lội 4 làn · Cầu nhảy lò xo · Quầy dừa tươi",
  },
  soccer_field: {
    emoji: "⚽",
    label: "Sân Bóng Đá 3-5-7",
    short: "Đá banh 3-5-7",
    desc: "Sân cỏ lớn · Sút xa [F] · Sút phạt 3-5-7 điểm",
  },
  library: {
    emoji: "📚",
    label: "Thư viện Code",
    short: "Thư viện",
    desc: "Bàn tự học · Kệ sách · Quả cầu Tri thức",
  },
  ai_lab: {
    emoji: "🤖",
    label: "Phòng Lab AI & Robotics",
    short: "Lab AI",
    desc: "Trạm Robot · Drone · Lõi Hologram",
  },
  cafe: {
    emoji: "☕",
    label: "Cafe Thảo luận Nhóm",
    short: "Cafe Nhóm",
    desc: "4 bàn nhóm tròn · Quầy Espresso & Matcha",
  },
  theater: {
    emoji: "🎬",
    label: "Hội trường Demo Day",
    short: "Hội trường",
    desc: "Sân khấu lớn · 18 ghế bậc thang · Bắp rang",
  },
  rooftop: {
    emoji: "🌿",
    label: "Vườn Sân thượng & Cá Koi",
    short: "Sân thượng",
    desc: "Hồ cá Koi · Cầu gỗ · Hoa anh đào",
  },
  expo: {
    emoji: "🚀",
    label: "Triển lãm sản phẩm",
    short: "Triển lãm",
    desc: "Gian trưng bày 3D sản phẩm cuối khóa",
  },
  playground: {
    emoji: "⚽",
    label: "Sân chơi & Giải lao",
    short: "Sân chơi",
    desc: "Bóng đá · Bệ phóng · Trà sữa · Photo Booth",
  },
  arena: {
    emoji: "🏟️",
    label: "Đấu trường Mini-Game",
    short: "Đấu trường",
    desc: "Sân trống 100% cho 7 Mini-Game",
  },
};

export function ClassroomExperience({ roomData }: { roomData: ClassroomRoomData }) {
  const isTeacher = roomData.currentUser.role === "teacher";

  const [selectedZone, setSelectedZone] = useState<RoomZone>("city");
  const [activeDistrict, setActiveDistrict] =
    useState<CityDistrictId>("central_plaza");
  const [isDriving, setIsDriving] = useState(false);
  const [showMinimap, setShowMinimap] = useState(true);
  const [sceneReady, setSceneReady] = useState(false);
  const [roomState, setRoomState] = useState<RoomState>(createInitialRoomState);

  // Tất cả học viên & giáo viên cùng sống chung trong 1 THÀNH PHỐ LIÊN HOÀN (`city`);
  // chỉ khi bật 7 Mini-Game cả lớp mới tự động vào Đấu trường (`arena`) rồi quay về Thành phố!
  const effectiveZone: RoomZone = roomState.activeGame
    ? "arena"
    : selectedZone === "city"
      ? "city"
      : roomState.photoBoothCountdown !== null
        ? "playground"
        : roomState.mode === "focus_code" || roomState.mode === "demo_day"
          ? "classroom"
          : selectedZone;

  const layout = useMemo(
    () =>
      buildZoneLayout(effectiveZone, roomData.roster.length, roomData.projects),
    [effectiveZone, roomData.projects, roomData.roster.length]
  );

  const [myAvatar, setMyAvatar] = useState<AvatarConfig>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = window.localStorage.getItem(
          `codeluma_avatar_3d_${roomData.classId}`
        );
        if (cached) {
          return sanitizeAvatarConfig(
            JSON.parse(cached),
            roomData.currentUser.avatar,
            roomData.currentUser.unlocks
          );
        }
      } catch {
        // ignore
      }
    }
    return roomData.currentUser.avatar;
  });

  const initialSpawn = useMemo(
    () =>
      getZoneSpawnPoint(
        "city",
        roomData.currentUser.userId,
        roomData.currentUser.role
      ),
    [roomData.currentUser.role, roomData.currentUser.userId]
  );

  const selfPlayerRef = useRef<PlayerState>({
    userId: roomData.currentUser.userId,
    fullName: roomData.currentUser.fullName,
    role: roomData.currentUser.role,
    zone: "city",
    x: initialSpawn.x,
    y: 0,
    z: initialSpawn.z,
    yaw: initialSpawn.yaw,
    targetX: null,
    targetZ: null,
    vx: 0,
    vz: 0,
    isRunning: false,
    isJumping: false,
    isDashing: false,
    seatedAt: null,
    emote: null,
    emoteExpiresAt: 0,
    speechBubble: null,
    speechExpiresAt: 0,
    avatar: myAvatar,
    badgeTitle: roomData.currentUser.unlocks.badgeTitle,
    lastUpdated: Date.now(),
  });

  const remotePlayersRef = useRef<Record<string, PlayerState>>({});
  const remoteTargetsRef = useRef<Record<string, MovePacket>>({});
  const soccerBallRef = useRef<SoccerBallState>(
    createInitialSoccerBall(getActiveSoccerBounds("city"))
  );
  const sparksRef = useRef<SparkProjectile[]>([]);
  const commandApiRef = useRef<SceneCommandApi | null>(null);
  const transportRef = useRef<SupabaseClassroomTransport | null>(null);

  const [connectionStatus, setConnectionStatus] = useState<
    "connecting" | "connected" | "offline"
  >("connecting");
  // Góc nhìn Isometric 3D cố định chếch từ trên xuống làm mặc định + Đồ họa Ultra GTA trên PC!
  const [cameraMode, setCameraMode] = useState<CameraMode>("isometric");
  const [graphicsQuality, setGraphicsQuality] =
    useState<GraphicsQuality>("ultra");
  const [tvMode, setTvMode] = useState(false);
  const [muted, setMuted] = useState(false);
  const [lofiOn, setLofiOn] = useState(false);

  // Popover tối giản (<10% màn hình — chỉ mở khi người dùng bấm!)
  const [showRoster, setShowRoster] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [showEmoteMenu, setShowEmoteMenu] = useState(false);
  const [showChatMenu, setShowChatMenu] = useState(false);
  const [showControlsHint, setShowControlsHint] = useState(true);

  const [avatarStudioOpen, setAvatarStudioOpen] = useState(false);
  const [whiteboardOpen, setWhiteboardOpen] = useState(false);
  const [vscodeOpen, setVscodeOpen] = useState(false);
  const [activeDeskSeatId, setActiveDeskSeatId] = useState<string | null>(null);
  const [arcadeModal, setArcadeModal] = useState<{
    machineId: ArcadeMachineId;
    hallOfFame?: boolean;
  } | null>(null);
  const [activeSeatActivityId, setActiveSeatActivityId] = useState<string | null>(
    null
  );
  const [pvpOpen, setPvpOpen] = useState(false);
  const [soccer357Open, setSoccer357Open] = useState(false);
  const [pvpMatch, setPvpMatch] = useState<ActivePvpMatch | null>(null);
  const [incomingPvpInvite, setIncomingPvpInvite] = useState<
    Extract<PvpPacket, { action: "invite" }> | null
  >(null);
  const [sessionLeaderboard, setSessionLeaderboard] =
    useState<SessionLeaderboardMap>({});
  const sessionLeaderboardRef = useRef<SessionLeaderboardMap>({});
  const [helpOpen, setHelpOpen] = useState(false);
  const [activeExpoProjectId, setActiveExpoProjectId] = useState<string | null>(
    null
  );
  const [whiteboardStrokes, setWhiteboardStrokes] = useState<WhiteboardStroke[]>(
    []
  );
  const [onlinePlayers, setOnlinePlayers] = useState<PlayerState[]>([
    selfPlayerRef.current,
  ]);
  const [focusUserId, setFocusUserId] = useState<string | null>(null);
  const [nearestHint, setNearestHint] = useState<InteractableHint | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [toastBanner, setToastBanner] = useState<string | null>(null);
  const [showRoomPicker, setShowRoomPicker] = useState(false);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string | null>(null);
  const [openDoors, setOpenDoors] = useState<
    Partial<Record<CityDoorId, boolean>>
  >({});
  const [passportOpen, setPassportOpen] = useState(false);
  const [activeNpcId, setActiveNpcId] = useState<string | null>(null);
  const [passport, setPassport] = useState<CityPassportState>(() => {
    const fallback = createInitialCityPassport();
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(
          `codeluma_city_passport_${roomData.classId}`
        );
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<CityPassportState>;
          return {
            ...fallback,
            ...parsed,
            questProgress: {
              ...fallback.questProgress,
              ...(parsed.questProgress ?? {}),
            },
          };
        }
      } catch {
        // ignore storage parse issues
      }
    }
    return fallback;
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        `codeluma_city_passport_${roomData.classId}`,
        JSON.stringify(passport)
      );
    } catch {
      // ignore quota issues
    }
  }, [passport, roomData.classId]);

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string, ms: number = 3200) => {
    setToastBanner(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToastBanner(null), ms);
  }, []);

  const broadcastRoomState = useCallback(
    (updater: (prev: RoomState) => RoomState) => {
      setRoomState((prev) => {
        const next = { ...updater(prev), updatedAt: Date.now() };
        transportRef.current?.sendRoomState(next);
        return next;
      });
    },
    []
  );

  // Tự dịch chuyển về điểm xuất phát sạch sẽ mỗi khi đổi khu vực (Đấu trường <-> Thành phố)
  const prevZoneRef = useRef<RoomZone>("city");
  useEffect(() => {
    if (effectiveZone === prevZoneRef.current) return;
    prevZoneRef.current = effectiveZone;
    if (
      effectiveZone === "city" ||
      effectiveZone === "soccer_field" ||
      effectiveZone === "playground"
    ) {
      const freshBall = createInitialSoccerBall(
        getActiveSoccerBounds(effectiveZone)
      );
      soccerBallRef.current = {
        ...freshBall,
        scoreLeft: soccerBallRef.current.scoreLeft,
        scoreRight: soccerBallRef.current.scoreRight,
      };
    }
    const sp = getZoneSpawnPoint(
      effectiveZone,
      roomData.currentUser.userId,
      roomData.currentUser.role
    );
    commandApiRef.current?.teleportSelf(
      sp.x,
      sp.z,
      sp.yaw,
      null,
      effectiveZone
    );
    transportRef.current?.updatePresence({
      userId: roomData.currentUser.userId,
      fullName: roomData.currentUser.fullName,
      role: roomData.currentUser.role,
      zone: effectiveZone,
      avatar: selfPlayerRef.current.avatar,
      badgeTitle: roomData.currentUser.unlocks.badgeTitle,
      x: sp.x,
      z: sp.z,
      yaw: sp.yaw,
    });
  }, [
    effectiveZone,
    roomData.currentUser.fullName,
    roomData.currentUser.role,
    roomData.currentUser.unlocks.badgeTitle,
    roomData.currentUser.userId,
  ]);

  // Kết nối Supabase Realtime theo đúng classId
  useEffect(() => {
    const transport = new SupabaseClassroomTransport(
      roomData.classId,
      roomData.currentUser.userId,
      {
        onStatusChange: (st) => {
          setConnectionStatus(st);
          if (st === "connected") {
            transport.sendArcadeScore({
              action: "request_sync",
              requesterId: roomData.currentUser.userId,
            });
          }
        },
        onPresenceSync: (members: PresencePayload[]) => {
          const nextRemotes: Record<string, PlayerState> = {};
          const now = Date.now();
          for (const m of members) {
            if (m.userId === roomData.currentUser.userId) continue;
            const prev = remotePlayersRef.current[m.userId];
            nextRemotes[m.userId] = prev
              ? {
                  ...prev,
                  fullName: m.fullName,
                  role: m.role,
                  zone: m.zone ?? prev.zone,
                  avatar: m.avatar,
                  badgeTitle: m.badgeTitle,
                }
              : {
                  userId: m.userId,
                  fullName: m.fullName,
                  role: m.role,
                  zone: m.zone ?? "city",
                  x: m.x,
                  y: 0,
                  z: m.z,
                  yaw: m.yaw,
                  targetX: null,
                  targetZ: null,
                  vx: 0,
                  vz: 0,
                  isRunning: false,
                  isJumping: false,
                  isDashing: false,
                  seatedAt: null,
                  emote: null,
                  emoteExpiresAt: 0,
                  speechBubble: null,
                  speechExpiresAt: 0,
                  avatar: m.avatar ?? defaultAvatarForUser(m.userId, m.role),
                  badgeTitle: m.badgeTitle,
                  lastUpdated: now,
                };
          }
          remotePlayersRef.current = nextRemotes;
        },
        onMove: (pkt) => {
          if (pkt.userId === roomData.currentUser.userId) return;
          remoteTargetsRef.current[pkt.userId] = pkt;
          if (!remotePlayersRef.current[pkt.userId]) {
            const rosterMatch = roomData.roster.find(
              (r) => r.userId === pkt.userId
            );
            remotePlayersRef.current[pkt.userId] = {
              userId: pkt.userId,
              fullName: rosterMatch?.fullName ?? "Thành viên lớp",
              role: rosterMatch?.role ?? "student",
              zone: pkt.zone ?? "classroom",
              x: pkt.x,
              y: pkt.y,
              z: pkt.z,
              yaw: pkt.yaw,
              targetX: pkt.targetX,
              targetZ: pkt.targetZ,
              vx: pkt.vx,
              vz: pkt.vz,
              isRunning: pkt.isRunning,
              isJumping: pkt.isJumping,
              isDashing: Boolean(pkt.isDashing),
              seatedAt: pkt.seatedAt,
              emote: null,
              emoteExpiresAt: 0,
              speechBubble: null,
              speechExpiresAt: 0,
              avatar:
                rosterMatch?.avatar ??
                defaultAvatarForUser(pkt.userId, "student"),
              badgeTitle: rosterMatch?.badgeTitle ?? null,
              lastUpdated: pkt.ts,
            };
          }
        },
        onEmote: (pkt) => {
          const remote = remotePlayersRef.current[pkt.userId];
          if (remote) {
            remote.emote = pkt.emote;
            remote.emoteExpiresAt = pkt.expiresAt;
            if (pkt.emote === "raise_hand" && isTeacher) {
              classroomAudio.play("bell");
              showToast(`🙋 ${remote.fullName} đang giơ tay hỏi bài!`);
            }
          }
        },
        onSpeech: (pkt) => {
          const remote = remotePlayersRef.current[pkt.userId];
          if (remote) {
            remote.speechBubble = pkt.text;
            remote.speechExpiresAt = pkt.expiresAt;
          }
        },
        onRoomState: (incoming) => {
          setRoomState((prev) => {
            if (incoming.updatedAt < prev.updatedAt) return prev;
            if (incoming.bellPulseAt > prev.bellPulseAt) {
              classroomAudio.play("bell");
              showToast("🔔 Thầy giáo rung chuông tập trung chú ý!");
            }
            if (incoming.fireworksAt > prev.fireworksAt) {
              classroomAudio.play("fireworks");
              showToast("🎉 Pháo hoa chúc mừng cả lớp!");
            }
            return incoming;
          });
        },
        onBallState: (ball) => {
          soccerBallRef.current = ball;
        },
        onBossHit: (pkt) => {
          classroomAudio.play("boss_hit");
          setRoomState((prev) => {
            if (prev.activeGame?.kind !== "boss_raid") return prev;
            const next = applyBossDamage(
              prev.activeGame,
              pkt.userId,
              pkt.fullName,
              pkt.damage,
              pkt.orbId,
              Date.now()
            );
            if (next.status === "victory" && prev.activeGame.status === "active") {
              classroomAudio.play("fireworks");
              showToast("🏆 CHIẾN THẮNG! Cả lớp đã hạ gục MEGA BUG 404!", 5000);
              return { ...prev, fireworksAt: Date.now(), activeGame: next };
            }
            return { ...prev, activeGame: next };
          });
        },
        onGemClaim: (pkt) => {
          setRoomState((prev) => {
            if (prev.activeGame?.kind !== "gem_rush") return prev;
            return {
              ...prev,
              activeGame: applyGemClaim(
                prev.activeGame,
                pkt.gemId,
                pkt.userId,
                pkt.fullName,
                pkt.comboMultiplier,
                Date.now()
              ),
            };
          });
        },
        onLavaEliminated: (pkt) => {
          setRoomState((prev) => {
            if (prev.activeGame?.kind !== "lava_floor") return prev;
            if (prev.activeGame.eliminated[pkt.userId]) return prev;
            showToast(
              `🔥 ${pkt.fullName} rơi xuống Dung Nham ở Vòng ${pkt.round}!`,
              2400
            );
            return {
              ...prev,
              activeGame: {
                ...prev.activeGame,
                eliminated: {
                  ...prev.activeGame.eliminated,
                  [pkt.userId]: { name: pkt.fullName, round: pkt.round },
                },
              },
            };
          });
        },
        onTurfPaint: (pkt) => {
          setRoomState((prev) => {
            if (prev.activeGame?.kind !== "turf_war") return prev;
            return {
              ...prev,
              activeGame: applyTurfPaint(
                prev.activeGame,
                pkt.tileIds,
                pkt.team,
                pkt.userId,
                pkt.fullName
              ),
            };
          });
        },
        onFlagAction: (pkt) => {
          if (pkt.action === "score") classroomAudio.play("goal");
          else if (pkt.action === "pickup") classroomAudio.play("gem_pickup");
          else classroomAudio.play("spark_hit");
          setRoomState((prev) => {
            if (prev.activeGame?.kind !== "capture_flag") return prev;
            const next = applyCaptureFlagEvent(prev.activeGame, pkt);
            if (pkt.action === "score") {
              showToast(
                `🚩 ${pkt.fullName} GHI ĐIỂM cho ${TEAM_META[pkt.scoringTeam].name}!`,
                3200
              );
            } else if (pkt.action === "pickup") {
              showToast(
                `🏃 ${pkt.fullName} đã cướp cờ ${TEAM_META[pkt.flagTeam].name}!`,
                2200
              );
            } else if (pkt.taggerName) {
              showToast(
                `🛡️ ${pkt.taggerName} đã chắn & trả cờ ${TEAM_META[pkt.flagTeam].name} về nhà!`,
                2200
              );
            }
            return {
              ...prev,
              fireworksAt:
                next.status === "finished" ? Date.now() : prev.fireworksAt,
              activeGame: next,
            };
          });
        },
        onSpark: (spark) => {
          sparksRef.current = [...sparksRef.current.slice(-24), spark];
        },
        onWhiteboard: (pkt) => {
          if (pkt.action === "clear") {
            setWhiteboardStrokes([]);
          } else if (pkt.action === "stroke" && pkt.stroke) {
            setWhiteboardStrokes((prev) => [...prev.slice(-120), pkt.stroke!]);
          }
        },
        onArcadeScore: (pkt) => {
          if (pkt.action === "request_sync") {
            const myEntries = Object.values(sessionLeaderboardRef.current)
              .flat()
              .filter((e) => e.userId === roomData.currentUser.userId);
            if (myEntries.length > 0) {
              transport.sendArcadeScore({
                action: "bulk_sync",
                entries: myEntries,
              });
            }
            return;
          }
          const incomingList: ArcadeScoreEntry[] =
            pkt.action === "entry" ? [pkt.entry] : pkt.entries;
          let map = sessionLeaderboardRef.current;
          let changed = false;
          for (const item of incomingList) {
            const res = upsertSessionScore(map, item);
            if (res.improved) {
              map = res.nextMap;
              changed = true;
              if (
                pkt.action === "entry" &&
                res.isNewTop1 &&
                item.userId !== roomData.currentUser.userId
              ) {
                showToast(
                  `👑 KỶ LỤC MỚI! ${item.fullName} vừa lên Top 1 máy ${item.gameEmoji} ${item.gameLabel} (${item.score}đ)!`,
                  3400
                );
              }
            }
          }
          if (changed) {
            sessionLeaderboardRef.current = map;
            setSessionLeaderboard(map);
          }
        },
        onPvpPacket: (pkt) => {
          const selfId = roomData.currentUser.userId;
          if (pkt.action === "invite") {
            if (pkt.guestId !== selfId) return;
            classroomAudio.play("bell");
            setIncomingPvpInvite(pkt);
            return;
          }
          if (pkt.action === "accept") {
            if (pkt.hostId !== selfId && pkt.guestId !== selfId) return;
            classroomAudio.play("quiz_win");
            setPvpMatch(
              createInitialPvpMatch({
                matchId: pkt.matchId,
                gameKind: pkt.gameKind,
                seed: pkt.seed,
                hostId: pkt.hostId,
                hostName: pkt.hostName,
                guestId: pkt.guestId,
                guestName: pkt.guestName,
                status: "active",
              })
            );
            setPvpOpen(true);
            return;
          }
          if (pkt.action === "decline") {
            if (pkt.toId !== selfId) return;
            showToast(`😅 ${pkt.fromName} đang bận chưa thể đấu 1v1 lúc này.`);
            setPvpMatch((prev) =>
              prev?.matchId === pkt.matchId ? null : prev
            );
            return;
          }
          if (pkt.action === "leave") {
            setPvpMatch((prev) => {
              if (!prev || prev.matchId !== pkt.matchId) return prev;
              showToast(`👋 ${pkt.fromName} đã rời bàn Song Đấu 1v1.`);
              return null;
            });
            return;
          }
          if (pkt.action === "rematch") {
            setPvpMatch((prev) => {
              if (!prev || prev.matchId !== pkt.matchId) return prev;
              classroomAudio.play("bell");
              return createInitialPvpMatch({
                matchId: prev.matchId,
                gameKind: pkt.gameKind,
                seed: pkt.newSeed,
                hostId: prev.hostId,
                hostName: prev.hostName,
                guestId: prev.guestId,
                guestName: prev.guestName,
                status: "active",
              });
            });
            return;
          }
          if (pkt.action === "caro_move") {
            setPvpMatch((prev) => {
              if (!prev || prev.matchId !== pkt.matchId) return prev;
              if (prev.caroBoard[pkt.cellIndex] !== "") return prev;
              const mark = pkt.userId === prev.hostId ? "X" : "O";
              const nextBoard = [...prev.caroBoard];
              nextBoard[pkt.cellIndex] = mark;
              return {
                ...prev,
                caroBoard: nextBoard,
                caroTurn: mark === "X" ? "O" : "X",
                lastMoveIdx: pkt.cellIndex,
              };
            });
            return;
          }
          if (pkt.action === "typing_progress") {
            setPvpMatch((prev) => {
              if (!prev || prev.matchId !== pkt.matchId) return prev;
              return {
                ...prev,
                typingByUser: {
                  ...prev.typingByUser,
                  [pkt.userId]: {
                    completedCount: pkt.completedCount,
                    wpm: pkt.wpm,
                    finishedAtMs: pkt.finishedAtMs,
                  },
                },
              };
            });
            return;
          }
          if (pkt.action === "duel_answer") {
            setPvpMatch((prev) => {
              if (!prev || prev.matchId !== pkt.matchId) return prev;
              return {
                ...prev,
                duelAnswersByUser: {
                  ...prev.duelAnswersByUser,
                  [pkt.userId]: {
                    ...(prev.duelAnswersByUser[pkt.userId] ?? {}),
                    [pkt.questionIndex]: {
                      opt: pkt.selectedOption,
                      pts: pkt.pointsEarned,
                    },
                  },
                },
              };
            });
          }
        },
      }
    );

    transport.connect({
      userId: roomData.currentUser.userId,
      fullName: roomData.currentUser.fullName,
      role: roomData.currentUser.role,
      zone: selfPlayerRef.current.zone,
      avatar: selfPlayerRef.current.avatar,
      badgeTitle: roomData.currentUser.unlocks.badgeTitle,
      x: selfPlayerRef.current.x,
      z: selfPlayerRef.current.z,
      yaw: selfPlayerRef.current.yaw,
    });
    transportRef.current = transport;

    return () => {
      transport.disconnect();
      transportRef.current = null;
      classroomAudio.setLofi(false);
    };
  }, [
    isTeacher,
    roomData.classId,
    roomData.currentUser.fullName,
    roomData.currentUser.role,
    roomData.currentUser.unlocks.badgeTitle,
    roomData.currentUser.userId,
    roomData.roster,
    showToast,
  ]);

  // Phản ứng tự động của nhân vật khi Thầy đổi chế độ phòng
  const prevGatherRef = useRef(0);
  useEffect(() => {
    const allIds = sortRosterIds([
      selfPlayerRef.current,
      ...Object.values(remotePlayersRef.current),
      ...roomData.roster.map((r) => ({ userId: r.userId, role: r.role })),
    ]);

    const targetAcademicZone: RoomZone =
      selectedZone === "city" ? "city" : "classroom";

    if (roomState.mode === "focus_code" && !isTeacher) {
      const targetLayout = buildZoneLayout(
        targetAcademicZone,
        roomData.roster.length,
        roomData.projects
      );
      const seat = assignFocusSeatForUser(
        roomData.currentUser.userId,
        "student",
        allIds,
        targetLayout.seats
      );
      if (seat) {
        setIsDriving(false);
        setActiveDistrict("academy");
        commandApiRef.current?.teleportSelf(
          seat.x,
          seat.z,
          seat.yaw,
          seat.id,
          targetAcademicZone
        );
        showToast("💻 Thầy bật chế độ Tập trung code — cả lớp ngồi vào bàn Tòa Học viện nhé!");
      }
    } else if (roomState.mode === "demo_day" && !isTeacher) {
      setIsDriving(false);
      setActiveDistrict("academy");
      const podiumPos =
        targetAcademicZone === "city" ? CITY_LANDMARKS.podium : PODIUM_SPOT_POS;
      if (roomState.presenterUserId === roomData.currentUser.userId) {
        commandApiRef.current?.teleportSelf(
          podiumPos.x,
          podiumPos.z,
          0,
          null,
          targetAcademicZone
        );
        showToast("🎤 Đến lượt em thuyết trình trên bục giảng Tòa Học viện rồi!");
      } else {
        const targetLayout = buildZoneLayout(
          targetAcademicZone,
          roomData.roster.length,
          roomData.projects
        );
        const seat = assignFocusSeatForUser(
          roomData.currentUser.userId,
          "student",
          allIds,
          targetLayout.seats
        );
        if (seat) {
          commandApiRef.current?.teleportSelf(
            seat.x,
            seat.z,
            seat.yaw,
            seat.id,
            targetAcademicZone
          );
        }
      }
    }
  }, [
    isTeacher,
    roomData.currentUser.userId,
    roomData.projects,
    roomData.roster,
    roomState.mode,
    roomState.presenterUserId,
    selectedZone,
    showToast,
  ]);

  useEffect(() => {
    if (roomState.gatherPulseAt > prevGatherRef.current) {
      prevGatherRef.current = roomState.gatherPulseAt;
      const targetZone: RoomZone = selectedZone === "city" ? "city" : "classroom";
      setIsDriving(false);
      setActiveDistrict("academy");
      const allIds = sortRosterIds(
        roomData.roster.map((r) => ({ userId: r.userId, role: r.role }))
      );
      const pos = computeGatherPositionForUser(
        roomData.currentUser.userId,
        roomData.currentUser.role,
        allIds,
        targetZone
      );
      commandApiRef.current?.teleportSelf(
        pos.x,
        pos.z,
        pos.yaw,
        null,
        targetZone
      );
      showToast("📣 Thầy giáo triệu hồi cả lớp tập hợp tại Tòa Học viện!");
    }
  }, [
    roomData.currentUser.role,
    roomData.currentUser.userId,
    roomData.roster,
    roomState.gatherPulseAt,
    selectedZone,
    showToast,
  ]);

  const triggerEmote = useCallback(
    (emoteId: EmoteId) => {
      const def = EMOTE_BY_ID[emoteId];
      if (!def) return;
      if (
        !isTeacher &&
        roomState.mode === "focus_code" &&
        !def.allowedInFocusMode
      ) {
        showToast(
          "💻 Đang giờ Tập trung code — chỉ dùng Giơ tay / Xong bài / Debug nhé!"
        );
        return;
      }
      const expiresAt = Date.now() + def.durationMs;
      selfPlayerRef.current.emote = emoteId;
      selfPlayerRef.current.emoteExpiresAt = expiresAt;
      transportRef.current?.sendEmote({
        userId: roomData.currentUser.userId,
        emote: emoteId,
        expiresAt,
      });
      setShowEmoteMenu(false);

      if (emoteId === "clap") classroomAudio.play("clap");
      if (emoteId === "fireworks" || emoteId === "done")
        classroomAudio.play("fireworks");
      if (emoteId === "raise_hand") classroomAudio.play("bell");
    },
    [isTeacher, roomData.currentUser.userId, roomState.mode, showToast]
  );

  const sendSpeech = useCallback(
    (rawText: string, isQuickPhrase: boolean = false) => {
      const text = rawText.trim().slice(0, 90);
      if (!text) return;
      if (!isTeacher && !isQuickPhrase && !roomState.freeChatEnabled) {
        showToast("💬 Thầy đang tạm tắt chat tự do, dùng câu nói nhanh nhé!");
        return;
      }
      const check = checkEducationalContent(text);
      if (!check.isAppropriate) {
        showToast(check.message ?? EDUCATIONAL_MODERATION_WARNING, 4500);
        return;
      }
      const expiresAt = Date.now() + 6_000;
      selfPlayerRef.current.speechBubble = text;
      selfPlayerRef.current.speechExpiresAt = expiresAt;
      transportRef.current?.sendSpeech({
        userId: roomData.currentUser.userId,
        fullName: roomData.currentUser.fullName,
        text,
        expiresAt,
      });
      setChatInput("");
      setShowChatMenu(false);
    },
    [
      isTeacher,
      roomData.currentUser.fullName,
      roomData.currentUser.userId,
      roomState.freeChatEnabled,
      showToast,
    ]
  );

  const handleVendingDrink = useCallback(() => {
    const drinks = [
      "🧋 Trà sữa Trân châu đường đen",
      "🍵 Matcha Kem sữa",
      "🍊 Nước cam tươi mát lạnh",
      "🍓 Soda Dâu Tây",
    ];
    const pick = drinks[Math.floor(Math.random() * drinks.length)];
    classroomAudio.play("gem_pickup");
    triggerEmote("boba");
    showToast(`🧃 Máy bán hàng vừa nhả ra 1 ly ${pick}!`);
  }, [showToast, triggerEmote]);

  const handleBookshelfTip = useCallback(() => {
    const tips = [
      "💡 Bí kíp #1: Đặt tên biến rõ nghĩa giúp code đọc dễ như đọc truyện!",
      "💡 Bí kíp #2: Gặp Bug đừng sợ — in giá trị biến ra kiểm tra từng bước là ra ngay!",
      "💡 Bí kíp #3: Chia bài toán lớn thành các hàm nhỏ gọn để dễ sửa và tái sử dụng!",
      "💡 Bí kíp #4: Lưu code thường xuyên và test từng chức năng ngay khi vừa viết xong!",
      "💡 Bí kíp #5: Vòng lặp giúp máy tính làm thay việc lặp lại — coder giỏi là coder biết tự động hóa!",
    ];
    const tip = tips[Math.floor(Math.random() * tips.length)];
    classroomAudio.play("quiz_win");
    sendSpeech(tip, true);
    showToast(tip, 4500);
  }, [sendSpeech, showToast]);

  const handleToggleJukebox = useCallback(() => {
    setLofiOn((prev) => {
      const next = !prev;
      classroomAudio.setLofi(next);
      classroomAudio.play("quiz_tick");
      showToast(
        next
          ? "🎹 Đã bật đĩa nhạc Lo-Fi chill phòng học!"
          : "🔇 Đã tạm dừng đĩa nhạc Lo-Fi."
      );
      return next;
    });
  }, [showToast]);

  const handleLibraryKiosk = useCallback(() => {
    const riddles = [
      "📚 Bí kíp Thư viện: Đọc kỹ thông báo lỗi (Error message) giúp tìm bug nhanh gấp 3 lần!",
      "📚 Đố vui Code: Trong Python, `bool('False')` trả về `True` vì chuỗi không rỗng!",
      "📚 Bí kíp Thư viện: Chia bài toán lớn thành các hàm nhỏ dưới 25 dòng sẽ cực dễ sửa lỗi.",
      "📚 Đố vui Code: Mảng có 10 phần tử thì chỉ số (index) cuối cùng luôn là `9`!",
      "📚 Bí kíp Thư viện: Đặt tên biến rõ nghĩa (`studentScore` thay vì `x1`) là thói quen của coder giỏi.",
    ];
    const pick = riddles[Math.floor(Math.random() * riddles.length)];
    classroomAudio.play("quiz_tick");
    triggerEmote("thinking");
    showToast(pick, 4600);
  }, [showToast, triggerEmote]);

  const handleAiCore = useCallback(() => {
    const ideas = [
      "🤖 Lõi AI gợi ý: Thử làm Bot nhận diện cảm xúc khuôn mặt để mở nhạc học bài!",
      "🤖 Lõi AI gợi ý: Thiết kế Robot phân loại rác tái chế bằng Camera AI siêu xịn!",
      "🤖 Lõi AI gợi ý: Tạo Trợ lý học từ vựng tiếng Anh tự đặt câu đố theo sở thích!",
      "🤖 Lõi AI gợi ý: Xây dựng Game né chướng ngại vật điều khiển bằng cử chỉ bàn tay!",
      "🤖 Lõi AI gợi ý: Làm ứng dụng gợi ý lịch ôn thi thông minh cho học sinh!",
    ];
    const pick = ideas[Math.floor(Math.random() * ideas.length)];
    classroomAudio.play("spark_hit");
    triggerEmote("speed_coder");
    showToast(pick, 4600);
  }, [showToast, triggerEmote]);

  const handleCoffeeBar = useCallback(() => {
    const drinks = [
      "☕ Barista pha tặng 1 ly Cacao Nóng đậm vị tiếp sức thảo luận nhóm!",
      "🍵 Barista pha tặng 1 ly Matcha Latte đá mát lạnh cực chill!",
      "🥐 Quầy Cafe tặng 1 chiếc Bánh Sừng Bò bơ thơm lừng!",
      "🧋 Barista pha tặng 1 ly Trà Đào Cam Sả tươi mát!",
    ];
    const pick = drinks[Math.floor(Math.random() * drinks.length)];
    classroomAudio.play("gem_pickup");
    triggerEmote("boba");
    showToast(pick, 3800);
  }, [showToast, triggerEmote]);

  const handlePopcornStand = useCallback(() => {
    classroomAudio.play("gem_pickup");
    triggerEmote("clap");
    showToast("🍿 Đã lấy hộp Bắp rang bơ nóng hổi — sẵn sàng cổ vũ Demo Day!", 3800);
  }, [showToast, triggerEmote]);

  const handleKoiPond = useCallback(() => {
    classroomAudio.play("quiz_tick");
    triggerEmote("heart");
    showToast("🐟 Đàn cá Koi vui mừng bơi lại quanh cầu gỗ khi em rải thức ăn!", 3800);
  }, [showToast, triggerEmote]);

  const advanceCityQuest = useCallback(
    (questId: CityQuestId) => {
      setPassport((prev) => {
        const res = recordCityQuestStep(prev, questId);
        if (res.justCompleted) {
          classroomAudio.play("quiz_win");
          showToast(
            `🎯 Hoàn thành nhiệm vụ "${res.justCompleted.title}"! (+${res.justCompleted.rewardXp} XP · +${res.justCompleted.rewardCoins} Xu)`,
            4200
          );
        }
        return res.next;
      });
    },
    [showToast]
  );

  const handleToggleDoor = useCallback(
    (doorId: CityDoorId) => {
      const door = CITY_DOOR_BY_ID[doorId];
      if (!door) return;
      classroomAudio.play("quiz_tick");
      setOpenDoors((prev) => {
        const nextOpen = !prev[doorId];
        showToast(
          nextOpen
            ? `🔓 Đã mở ${door.label} — mời bước vào!`
            : `🚪 Đã khép ${door.label}`,
          2000
        );
        if (nextOpen) {
          setPassport((p) => {
            if (p.openedDoorIds.includes(doorId)) return p;
            const withDoor: CityPassportState = {
              ...p,
              openedDoorIds: [...p.openedDoorIds, doorId],
            };
            const res = recordCityQuestStep(withDoor, "open_doors");
            if (res.justCompleted) {
              classroomAudio.play("quiz_win");
              showToast(
                `🎯 Hoàn thành nhiệm vụ "${res.justCompleted.title}"! (+${res.justCompleted.rewardCoins} Xu)`,
                4000
              );
            }
            return res.next;
          });
        }
        return { ...prev, [doorId]: nextOpen };
      });
    },
    [showToast]
  );

  const handleTalkNpc = useCallback((npcId: string) => {
    classroomAudio.play("quiz_tick");
    setActiveNpcId(npcId);
  }, []);

  const handleSolvedNpcQuiz = useCallback(
    (quiz: NpcQuizQuestion, npc: CityNpcPedestrian) => {
      classroomAudio.play("quiz_win");
      triggerEmote("done");
      setPassport((prev) => {
        if (prev.solvedQuizIds.includes(quiz.id)) return prev;
        const rewarded: CityPassportState = {
          ...prev,
          xp: prev.xp + quiz.rewardXp,
          coins: prev.coins + quiz.rewardCoins,
          solvedQuizIds: [...prev.solvedQuizIds, quiz.id],
        };
        const res = recordCityQuestStep(rewarded, "npc_riddles");
        if (res.justCompleted) {
          showToast(
            `🏆 Tuyệt đỉnh! Hoàn thành "${res.justCompleted.title}" (+${
              quiz.rewardCoins + res.justCompleted.rewardCoins
            } Xu)!`,
            4400
          );
        } else {
          showToast(
            `🎉 Chính xác! ${npc.name} thưởng +${quiz.rewardCoins} Xu & +${quiz.rewardXp} XP!`,
            3600
          );
        }
        return res.next;
      });
    },
    [showToast, triggerEmote]
  );

  const handleTakeBusStop = useCallback(
    (stopId: string) => {
      const stop = CITY_BUS_STOPS.find((s) => s.id === stopId);
      if (!stop) return;
      const dest =
        CITY_BUS_STOPS.find((s) => s.id === stop.nextStopId) ?? CITY_BUS_STOPS[0];
      classroomAudio.play("turbo");
      setIsDriving(false);
      commandApiRef.current?.teleportSelf(dest.dropX, dest.dropZ, 0, null, "city");
      advanceCityQuest("city_transit");
      showToast(`🚌 Tuyến Xe buýt nhanh vừa đưa bạn tới ${dest.name}!`, 2800);
    },
    [advanceCityQuest, showToast]
  );

  const handleCollectCrystal = useCallback(
    (crystalId: string) => {
      const crystal = CITY_KNOWLEDGE_CRYSTALS.find((c) => c.id === crystalId);
      if (!crystal) return;
      triggerEmote("fireworks");
      setPassport((prev) => {
        if (prev.collectedCrystals.includes(crystal.id)) return prev;
        const rewarded: CityPassportState = {
          ...prev,
          xp: prev.xp + crystal.rewardXp,
          coins: prev.coins + crystal.rewardCoins,
          collectedCrystals: [...prev.collectedCrystals, crystal.id],
        };
        const res = recordCityQuestStep(rewarded, "collect_crystals");
        showToast(
          `💎 ${crystal.title} (+${crystal.rewardCoins} Xu): ${crystal.fact}`,
          5400
        );
        return res.next;
      });
    },
    [showToast, triggerEmote]
  );

  const handleFountainWish = useCallback(() => {
    classroomAudio.play("gem_pickup");
    triggerEmote("heart");
    advanceCityQuest("city_transit");
    showToast(
      "⛲ Đã tung đồng xu ước nguyện xuống Đài Phun Nước — chúc em code mượt 0 bug!",
      3800
    );
  }, [advanceCityQuest, showToast, triggerEmote]);

  const handleIceCreamCart = useCallback(() => {
    const flavors = [
      "🍦 Kem Ốc Quế Dâu - Vani mát lạnh",
      "🍫 Kem Sô-cô-la Hạnh nhân giòn tan",
      "🍵 Kem Matcha Đậu đỏ Nhật Bản",
      "🥭 Kem Xoài Nhiệt đới tươi mát",
    ];
    const pick = flavors[Math.floor(Math.random() * flavors.length)];
    classroomAudio.play("gem_pickup");
    triggerEmote("boba");
    showToast(`🍦 Xe Kem Công Viên tặng bạn 1 cây ${pick}!`, 3600);
  }, [showToast, triggerEmote]);

  const handlePoolBar = useCallback(() => {
    const drinks = [
      "🥥 Dừa Tươi Hồ Bơi Resort mát rượi",
      "🍍 Sinh tố Dứa Nhiệt Đới ngọt thanh",
      "🍉 Nước Ép Dưa Hấu Đá Tuyết",
      "🍊 Cocktail Cam Đào Không Cồn",
    ];
    const pick = drinks[Math.floor(Math.random() * drinks.length)];
    classroomAudio.play("gem_pickup");
    triggerEmote("boba");
    showToast(`🏖️ Quầy Bar Hồ Bơi vừa pha 1 phần ${pick}!`, 3600);
  }, [showToast, triggerEmote]);

  const handleOpenSoccerBoard = useCallback(() => {
    setShowEmoteMenu(false);
    setShowChatMenu(false);
    setShowRoomPicker(false);
    setActiveDeskSeatId(null);
    setArcadeModal(null);
    setVscodeOpen(false);
    setActiveSeatActivityId(null);
    setPvpOpen(false);
    setSoccer357Open(true);
    advanceCityQuest("outdoor_sport");
  }, [advanceCityQuest]);

  const openDeskStation = useCallback(
    (seatId?: string, forceVSCode: boolean = false) => {
      const targetSeatId = seatId ?? selfPlayerRef.current.seatedAt ?? "seat-desk-1";
      if (selfPlayerRef.current.seatedAt !== targetSeatId) {
        commandApiRef.current?.sitAtNearestOrSeat(targetSeatId);
      }
      setShowEmoteMenu(false);
      setShowChatMenu(false);
      advanceCityQuest("practice_station");
      const station = getDeskStationBySeatId(targetSeatId);
      if (forceVSCode || station.id === "vscode") {
        setActiveDeskSeatId(null);
        setVscodeOpen(true);
        triggerEmote("speed_coder");
      } else {
        setVscodeOpen(false);
        setActiveDeskSeatId(targetSeatId);
      }
    },
    [advanceCityQuest, triggerEmote]
  );

  const handleReportLiveScore = useCallback(
    (gameKey: string, gameLabel: string, gameEmoji: string, score: number) => {
      const entry: ArcadeScoreEntry = {
        gameKey,
        gameLabel,
        gameEmoji,
        userId: roomData.currentUser.userId,
        fullName: roomData.currentUser.fullName,
        score,
        ts: Date.now(),
      };
      const res = upsertSessionScore(sessionLeaderboardRef.current, entry);
      if (res.improved) {
        sessionLeaderboardRef.current = res.nextMap;
        setSessionLeaderboard(res.nextMap);
        transportRef.current?.sendArcadeScore({ action: "entry", entry });
      }
    },
    [roomData.currentUser.fullName, roomData.currentUser.userId]
  );

  const openPvpLobby = useCallback(() => {
    setActiveDeskSeatId(null);
    setArcadeModal(null);
    setVscodeOpen(false);
    setActiveSeatActivityId(null);
    setSoccer357Open(false);
    setPvpOpen(true);
  }, []);

  const openArcadeMachine = useCallback(
    (
      machineId: ArcadeMachineId,
      seatId?: string,
      hallOfFame: boolean = false
    ) => {
      if (
        seatId &&
        (effectiveZone === "arcade" || effectiveZone === "city") &&
        selfPlayerRef.current.seatedAt !== seatId
      ) {
        setIsDriving(false);
        commandApiRef.current?.sitAtNearestOrSeat(seatId);
      }
      setShowEmoteMenu(false);
      setShowChatMenu(false);
      setShowRoomPicker(false);
      setVscodeOpen(false);
      setActiveDeskSeatId(null);
      setActiveSeatActivityId(null);
      setSoccer357Open(false);
      setArcadeModal({ machineId, hallOfFame });
      advanceCityQuest("practice_station");
      triggerEmote("speed_coder");
    },
    [advanceCityQuest, effectiveZone, triggerEmote]
  );

  const handleInteract = useCallback(() => {
    const self = selfPlayerRef.current;
    // Đang ngồi tại bàn máy tính → bấm E mở đúng game / ứng dụng của máy đó!
    if (self.seatedAt?.startsWith("seat-desk-")) {
      openDeskStation(self.seatedAt);
      return;
    }
    // Đang ngồi/đứng tại Máy Thùng Phòng Game Arcade → bấm E chiến ngay máy đó!
    const arcadeSeated = getArcadeMachineBySeatId(self.seatedAt);
    if (arcadeSeated) {
      openArcadeMachine(arcadeSeated.id, arcadeSeated.seatId);
      return;
    }
    if (self.seatedAt?.startsWith("seat-soccer-")) {
      handleOpenSoccerBoard();
      return;
    }
    // Đang ngồi tại bất kỳ vị trí nào khác (Bàn đọc sách, Lab AI, Cafe, Hội trường, Sân thượng, Sofa, Bàn GV) → bấm E mở hoạt động tương tác riêng!
    if (self.seatedAt && getSeatActivity(self.seatedAt)) {
      setShowEmoteMenu(false);
      setShowChatMenu(false);
      setShowRoomPicker(false);
      setActiveSeatActivityId(self.seatedAt);
      return;
    }
    if (self.seatedAt && (!nearestHint || nearestHint.kind === "seat")) {
      const locked =
        !isTeacher &&
        (roomState.mode === "focus_code" ||
          (roomState.mode === "demo_day" &&
            roomState.presenterUserId !== self.userId));
      if (!locked) {
        commandApiRef.current?.standUp();
      }
      return;
    }
    if (!nearestHint) return;
    switch (nearestHint.kind) {
      case "seat": {
        setIsDriving(false);
        commandApiRef.current?.sitAtNearestOrSeat(nearestHint.id);
        if (nearestHint.id.startsWith("seat-desk-")) {
          const station = getDeskStationBySeatId(nearestHint.id);
          const deskNum = getDeskNumberFromSeatId(nearestHint.id);
          showToast(
            `${station.emoji} Đã ngồi vào Máy #${deskNum} (${station.shortName}) — nhấn [E] lần nữa để mở!`
          );
        } else if (nearestHint.id.startsWith("seat-arcade-")) {
          const arc = getArcadeMachineBySeatId(nearestHint.id);
          if (arc) {
            showToast(
              `${arc.emoji} Đã vào Máy Arcade #${arc.machineNumber} (${arc.shortName}) — nhấn [E] lần nữa để chơi ngay!`
            );
          }
        } else if (nearestHint.id.startsWith("seat-soccer-")) {
          showToast(
            "⚽ Đã ngồi vào Khu Kỹ Thuật — nhấn [E] lần nữa để mở Bảng Đá Banh 3-5-7!"
          );
        } else {
          const act = getSeatActivity(nearestHint.id);
          if (act) {
            showToast(
              `${act.emoji} Đã ngồi xuống — nhấn [E] lần nữa để ${act.actionLabel}!`
            );
          }
        }
        break;
      }
      case "expo":
        if (nearestHint.projectId) {
          setActiveExpoProjectId(nearestHint.projectId);
        }
        break;
      case "whiteboard":
        setWhiteboardOpen(true);
        break;
      case "boba":
        triggerEmote("boba");
        showToast("🧋 Đã lấy 1 ly trà sữa CodeLuma cực mát!");
        break;
      case "vending":
        handleVendingDrink();
        break;
      case "bookshelf":
        handleBookshelfTip();
        break;
      case "jukebox":
        handleToggleJukebox();
        break;
      case "library_kiosk":
        handleLibraryKiosk();
        break;
      case "ai_core":
        handleAiCore();
        break;
      case "coffee_bar":
        handleCoffeeBar();
        break;
      case "popcorn_stand":
        handlePopcornStand();
        break;
      case "koi_pond":
        handleKoiPond();
        break;
      case "arcade_hall":
        openArcadeMachine("turbo_racer", undefined, true);
        break;
      case "park_fountain":
        handleFountainWish();
        break;
      case "park_icecream":
        handleIceCreamCart();
        break;
      case "pool_bar":
        handlePoolBar();
        break;
      case "soccer_board":
        handleOpenSoccerBoard();
        break;
      case "city_door":
        handleToggleDoor(nearestHint.id as CityDoorId);
        break;
      case "city_npc":
        handleTalkNpc(nearestHint.id);
        break;
      case "bus_stop":
        handleTakeBusStop(nearestHint.id);
        break;
      case "photo_booth":
        triggerEmote("dance");
        showToast("📸 Sẵn sàng tạo dáng chụp ảnh kỷ niệm!");
        break;
    }
  }, [
    handleAiCore,
    handleBookshelfTip,
    handleCoffeeBar,
    handleFountainWish,
    handleIceCreamCart,
    handleKoiPond,
    handleLibraryKiosk,
    handleOpenSoccerBoard,
    handlePoolBar,
    handlePopcornStand,
    handleTakeBusStop,
    handleTalkNpc,
    handleToggleDoor,
    handleToggleJukebox,
    handleVendingDrink,
    isTeacher,
    nearestHint,
    openArcadeMachine,
    openDeskStation,
    roomState.mode,
    roomState.presenterUserId,
    showToast,
    triggerEmote,
  ]);

  // Phím tắt toàn cục: 1–9 Emote, E Tương tác, C Đổi Camera, Enter mở Chat, Esc đóng popup
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        if (e.code === "Escape") {
          setShowChatMenu(false);
          setVscodeOpen(false);
        }
        return;
      }
      if (e.code === "Escape") {
        setAvatarStudioOpen(false);
        setWhiteboardOpen(false);
        setVscodeOpen(false);
        setActiveDeskSeatId(null);
        setArcadeModal(null);
        setPvpOpen(false);
        setSoccer357Open(false);
        setPassportOpen(false);
        setActiveNpcId(null);
        setActiveSeatActivityId(null);
        setHelpOpen(false);
        setActiveExpoProjectId(null);
        setTvMode(false);
        setShowRoster(false);
        setShowSettingsMenu(false);
        setShowEmoteMenu(false);
        setShowChatMenu(false);
        setShowRoomPicker(false);
        setFocusUserId(null);
        return;
      }
      if (
        avatarStudioOpen ||
        whiteboardOpen ||
        vscodeOpen ||
        Boolean(activeDeskSeatId) ||
        Boolean(arcadeModal) ||
        pvpOpen ||
        soccer357Open ||
        passportOpen ||
        Boolean(activeNpcId) ||
        Boolean(activeSeatActivityId) ||
        activeExpoProjectId
      )
        return;

      if (e.code === "KeyQ") {
        e.preventDefault();
        setPassportOpen((v) => !v);
        return;
      }

      if (e.code === "KeyH") {
        e.preventDefault();
        setHelpOpen((v) => !v);
        return;
      }
      if (helpOpen) return;

      if (e.code === "Enter") {
        e.preventDefault();
        setShowChatMenu((v) => !v);
        setShowEmoteMenu(false);
        return;
      }
      if (e.code === "KeyE") {
        e.preventDefault();
        handleInteract();
        return;
      }
      if (e.code === "KeyV") {
        if (effectiveZone === "city" && !selfPlayerRef.current.seatedAt) {
          e.preventDefault();
          const veh = CITY_VEHICLE_BY_ID[passport.selectedVehicle];
          setIsDriving((prev) => {
            const next = !prev;
            classroomAudio.play("turbo");
            showToast(
              next
                ? `${veh.emoji} Đã gọi ${veh.name} — WASD / Click để lướt trên phố!`
                : "🚶 Đã cất phương tiện để đi bộ khám phá khu phố",
              2200
            );
            return next;
          });
        }
        return;
      }
      if (e.code === "KeyM") {
        e.preventDefault();
        setShowMinimap((v) => !v);
        return;
      }
      if (e.code === "KeyC") {
        e.preventDefault();
        setCameraMode((prev) =>
          prev === "isometric"
            ? "third_person"
            : prev === "third_person"
              ? "first_person"
              : "isometric"
        );
        return;
      }
      const numMatch = /^Digit([1-9])$/.exec(e.code);
      if (numMatch) {
        const idx = Number(numMatch[1]) - 1;
        const emoteDef = EMOTE_LIST[idx];
        if (emoteDef) {
          e.preventDefault();
          triggerEmote(emoteDef.id);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeDeskSeatId,
    activeExpoProjectId,
    activeNpcId,
    activeSeatActivityId,
    arcadeModal,
    avatarStudioOpen,
    effectiveZone,
    handleInteract,
    helpOpen,
    passport.selectedVehicle,
    passportOpen,
    pvpOpen,
    showToast,
    soccer357Open,
    triggerEmote,
    vscodeOpen,
    whiteboardOpen,
  ]);

  // Tự xếp đội hình vào khu Photo Booth (ngay tại Công viên Thành phố!) khi Thầy bấm chụp ảnh
  useEffect(() => {
    if (roomState.photoBoothCountdown === null) return;
    const targetZone: RoomZone = selectedZone === "city" ? "city" : "playground";
    setIsDriving(false);
    const allIds = sortRosterIds(
      roomData.roster.map((r) => ({ userId: r.userId, role: r.role }))
    );
    const pos = computePhotoFormationForUser(
      roomData.currentUser.userId,
      roomData.currentUser.role,
      allIds,
      targetZone
    );
    commandApiRef.current?.teleportSelf(
      pos.x,
      pos.z,
      pos.yaw,
      null,
      targetZone
    );
    if (roomState.photoBoothCountdown === 1) {
      triggerEmote("done");
    }
  }, [
    roomData.currentUser.role,
    roomData.currentUser.userId,
    roomData.roster,
    roomState.photoBoothCountdown,
    selectedZone,
    triggerEmote,
  ]);

  // Giáo viên chạy đồng hồ chuyển pha cho Boss Raid, Sàn Dung Nham & Đua Săn Ngọc
  useEffect(() => {
    if (!isTeacher || !roomState.activeGame) return undefined;

    if (
      roomState.activeGame.kind === "boss_raid" &&
      roomState.activeGame.status === "active"
    ) {
      const rem = roomState.activeGame.endsAt - Date.now();
      const t = window.setTimeout(() => {
        broadcastRoomState((prev) =>
          prev.activeGame?.kind === "boss_raid" &&
          prev.activeGame.status === "active"
            ? { ...prev, activeGame: { ...prev.activeGame, status: "defeat" } }
            : prev
        );
      }, Math.max(50, rem));
      return () => window.clearTimeout(t);
    }

    if (
      roomState.activeGame.kind === "lava_floor" &&
      roomState.activeGame.status === "active"
    ) {
      const rem = roomState.activeGame.phaseEndsAt - Date.now();
      const t = window.setTimeout(() => {
        classroomAudio.play(
          roomState.activeGame?.kind === "lava_floor" &&
            roomState.activeGame.phase === "countdown"
            ? "lava_drop"
            : "quiz_tick"
        );
        broadcastRoomState((prev) =>
          prev.activeGame?.kind === "lava_floor"
            ? {
                ...prev,
                activeGame: advanceLavaRound(prev.activeGame, Date.now()),
              }
            : prev
        );
      }, Math.max(80, rem));
      return () => window.clearTimeout(t);
    }

    if (
      roomState.activeGame.kind === "gem_rush" &&
      roomState.activeGame.status === "active"
    ) {
      const rem = roomState.activeGame.endsAt - Date.now();
      const t = window.setTimeout(() => {
        classroomAudio.play("fireworks");
        broadcastRoomState((prev) =>
          prev.activeGame?.kind === "gem_rush"
            ? {
                ...prev,
                fireworksAt: Date.now(),
                activeGame: { ...prev.activeGame, status: "finished" },
              }
            : prev
        );
      }, Math.max(50, rem));
      return () => window.clearTimeout(t);
    }

    if (
      (roomState.activeGame.kind === "turf_war" ||
        roomState.activeGame.kind === "capture_flag") &&
      roomState.activeGame.status === "active"
    ) {
      const kind = roomState.activeGame.kind;
      const rem = roomState.activeGame.endsAt - Date.now();
      const t = window.setTimeout(() => {
        classroomAudio.play("fireworks");
        broadcastRoomState((prev) =>
          prev.activeGame?.kind === kind
            ? {
                ...prev,
                fireworksAt: Date.now(),
                activeGame: { ...prev.activeGame, status: "finished" },
              }
            : prev
        );
      }, Math.max(50, rem));
      return () => window.clearTimeout(t);
    }

    return undefined;
  }, [broadcastRoomState, isTeacher, roomState.activeGame]);

  // --- Các lệnh quyền năng của Giáo viên ---
  const handleStartQuizAi = async (topicHint: string) => {
    setIsGeneratingQuiz(true);
    const res = await generateClassroomQuizAction(roomData.classId, topicHint);
    setIsGeneratingQuiz(false);
    if (res.notice) showToast(res.notice, 4200);
    classroomAudio.play("bell");
    broadcastRoomState((prev) => ({
      ...prev,
      mode: "free",
      randomGroups: null,
      activeGame: {
        kind: "quiz_arena",
        status: "question",
        questions: res.questions,
        currentIndex: 0,
        phaseEndsAt: Date.now() + 14_000,
        scores: {},
        lastAnswers: {},
      },
    }));
  };

  const handleAdvanceQuiz = () => {
    broadcastRoomState((prev) => {
      if (prev.activeGame?.kind !== "quiz_arena") return prev;
      const g = prev.activeGame;
      if (g.status === "question") {
        const q = g.questions[g.currentIndex];
        const all = [
          selfPlayerRef.current,
          ...Object.values(remotePlayersRef.current),
        ];
        const scored = scoreQuizRound(all, q.correctIndex, g.scores);
        classroomAudio.play("quiz_win");
        return {
          ...prev,
          activeGame: {
            ...g,
            status: "reveal",
            phaseEndsAt: Date.now() + 6_000,
            scores: scored.scores,
            lastAnswers: scored.lastAnswers,
          },
        };
      }
      if (g.currentIndex + 1 < g.questions.length) {
        classroomAudio.play("quiz_tick");
        return {
          ...prev,
          activeGame: {
            ...g,
            status: "question",
            currentIndex: g.currentIndex + 1,
            phaseEndsAt: Date.now() + 14_000,
          },
        };
      }
      classroomAudio.play("fireworks");
      return {
        ...prev,
        fireworksAt: Date.now(),
        activeGame: { ...g, status: "finished" },
      };
    });
  };

  const handleStartBossRaid = () => {
    const bossState = createBossRaidState(onlinePlayers.length, Date.now());
    classroomAudio.play("bell");
    showToast(
      "🐉 MEGA BUG 404 xuất hiện ở Đấu trường! Nhảy Space né Laser & bấm [F] bắn Boss!",
      4200
    );
    broadcastRoomState((prev) => ({
      ...prev,
      mode: "free",
      randomGroups: null,
      activeGame: bossState,
    }));
  };

  const handleStartTurfWar = () => {
    const allIds = Array.from(
      new Set([
        ...onlinePlayers.map((p) => p.userId),
        ...roomData.roster.map((r) => r.userId),
      ])
    );
    const turfState = createTurfWarState(allIds, Date.now());
    const myTeam = turfState.teamByUser[roomData.currentUser.userId] ?? "blue";
    classroomAudio.play("bell");
    showToast(
      `🎨 TÔ MÀU LÃNH THỔ 60s! Bạn ở ${TEAM_META[myTeam].emoji} ${TEAM_META[myTeam].name} — chạy tô màu & bấm [F] ném Bom Sơn!`,
      4500
    );
    broadcastRoomState((prev) => ({
      ...prev,
      mode: "free",
      randomGroups: null,
      activeGame: turfState,
    }));
  };

  const handleStartCaptureFlag = () => {
    const allIds = Array.from(
      new Set([
        ...onlinePlayers.map((p) => p.userId),
        ...roomData.roster.map((r) => r.userId),
      ])
    );
    const ctfState = createCaptureFlagState(allIds, Date.now());
    const myTeam = ctfState.teamByUser[roomData.currentUser.userId] ?? "blue";
    classroomAudio.play("bell");
    showToast(
      `🚩 CƯỚP CỜ MÃ NGUỒN! Bạn ở ${TEAM_META[myTeam].emoji} ${TEAM_META[myTeam].name} — cướp cờ đối thủ mang về nhà!`,
      4500
    );
    broadcastRoomState((prev) => ({
      ...prev,
      mode: "free",
      randomGroups: null,
      activeGame: ctfState,
    }));
  };

  const handleStartLavaFloor = () => {
    const lavaState = createLavaFloorState(Date.now());
    classroomAudio.play("bell");
    showToast("🌋 SÀN DUNG NHAM 5×5! Chạy nhanh vào ô xanh & dùng Space×2 nhảy khe!", 4200);
    broadcastRoomState((prev) => ({
      ...prev,
      mode: "free",
      randomGroups: null,
      activeGame: lavaState,
    }));
  };

  const handleStartGemRush = () => {
    const gemState = createGemRushState(Date.now());
    classroomAudio.play("bell");
    showToast("💎 ĐUA SĂN NGỌC 60s! Đạp Bệ Phóng lấy Sao trên cao (+30đ) & giữ Combo x4!", 4200);
    broadcastRoomState((prev) => ({
      ...prev,
      mode: "free",
      randomGroups: null,
      activeGame: gemState,
    }));
  };

  const handleStartCodeFreeze = () => {
    classroomAudio.play("bell");
    broadcastRoomState((prev) => ({
      ...prev,
      mode: "free",
      activeGame: {
        kind: "code_freeze",
        status: "green",
        round: 1,
        nextSwitchAt: Date.now() + 5_000,
        winners: [],
        caughtUserIds: [],
      },
    }));
  };

  const handleToggleCodeFreezeLight = () => {
    broadcastRoomState((prev) => {
      if (prev.activeGame?.kind !== "code_freeze") return prev;
      const nextStatus = prev.activeGame.status === "red" ? "green" : "red";
      classroomAudio.play(nextStatus === "red" ? "bell" : "quiz_tick");
      return {
        ...prev,
        activeGame: {
          ...prev.activeGame,
          status: nextStatus,
          round: prev.activeGame.round + 1,
        },
      };
    });
  };

  const handleSpinSpotlight = () => {
    const candidates = onlinePlayers.filter((p) => p.role === "student");
    const pool = candidates.length > 0 ? candidates : onlinePlayers;
    if (pool.length === 0) return;

    let tick = 0;
    const interval = window.setInterval(() => {
      const pick = pool[tick % pool.length];
      tick += 1;
      classroomAudio.play("quiz_tick");
      broadcastRoomState((prev) => ({
        ...prev,
        spotlightUserId: pick.userId,
        spotlightSpinningUntil: Date.now() + 300,
      }));
      if (tick >= 10) {
        window.clearInterval(interval);
        const winner = pool[Math.floor(Math.random() * pool.length)];
        classroomAudio.play("quiz_win");
        showToast(`🔦 Đèn Spotlight chọn trúng: ${winner.fullName}!`, 4500);
        setFocusUserId(winner.userId);
        window.setTimeout(() => setFocusUserId(null), 4000);
        broadcastRoomState((prev) => ({
          ...prev,
          spotlightUserId: winner.userId,
          spotlightSpinningUntil: 0,
        }));
      }
    }, 170);
  };

  const handleStartPhotoBooth = () => {
    const runStep = (sec: number) => {
      classroomAudio.play("quiz_tick");
      broadcastRoomState((prev) => ({ ...prev, photoBoothCountdown: sec }));
    };
    runStep(3);
    window.setTimeout(() => runStep(2), 1000);
    window.setTimeout(() => runStep(1), 2000);
    window.setTimeout(() => {
      classroomAudio.play("shutter");
      const png = commandApiRef.current?.captureSnapshotPng() ?? null;
      if (png) setCapturedPhotoUrl(png);
      broadcastRoomState((prev) => ({
        ...prev,
        photoBoothCountdown: null,
        photoBoothCapturedAt: Date.now(),
        fireworksAt: Date.now(),
      }));
    }, 3100);
  };

  const handleBossHitLocal = useCallback(
    (damage: number, orbId: string | null) => {
      classroomAudio.play("boss_hit");
      transportRef.current?.sendBossHit({
        orbId,
        damage,
        userId: roomData.currentUser.userId,
        fullName: roomData.currentUser.fullName,
      });
      setRoomState((prev) => {
        if (prev.activeGame?.kind !== "boss_raid") return prev;
        const next = applyBossDamage(
          prev.activeGame,
          roomData.currentUser.userId,
          roomData.currentUser.fullName,
          damage,
          orbId,
          Date.now()
        );
        if (next.status === "victory" && prev.activeGame.status === "active") {
          classroomAudio.play("fireworks");
          showToast("🏆 CHIẾN THẮNG! Cả lớp đã hạ gục MEGA BUG 404!", 5000);
          return { ...prev, fireworksAt: Date.now(), activeGame: next };
        }
        return { ...prev, activeGame: next };
      });
    },
    [roomData.currentUser.fullName, roomData.currentUser.userId, showToast]
  );

  const handleClaimGemLocal = useCallback(
    (gem: GemEntity, comboMultiplier: number) => {
      transportRef.current?.sendGemClaim({
        gemId: gem.id,
        userId: roomData.currentUser.userId,
        fullName: roomData.currentUser.fullName,
        comboMultiplier,
      });
      if (gem.kind === "trap_bug") {
        showToast("💣 Úi! Đụng Bug đỏ (-15đ) — mất chuỗi Combo!", 1800);
      } else if (gem.kind === "turbo_magnet") {
        showToast("⚡ NAM CHÂM + SIÊU TỐC ĐỘ 6 GIÂY!", 2200);
      } else if (gem.kind === "gold_sky") {
        showToast(
          `🌟 Sao Bay Cao! +${gem.points * comboMultiplier}đ (x${comboMultiplier})`,
          1800
        );
      } else if (comboMultiplier >= 2) {
        showToast(
          `🔥 COMBO x${comboMultiplier}! +${gem.points * comboMultiplier}đ`,
          1400
        );
      }
      setRoomState((prev) => {
        if (prev.activeGame?.kind !== "gem_rush") return prev;
        return {
          ...prev,
          activeGame: applyGemClaim(
            prev.activeGame,
            gem.id,
            roomData.currentUser.userId,
            roomData.currentUser.fullName,
            comboMultiplier,
            Date.now()
          ),
        };
      });
    },
    [roomData.currentUser.fullName, roomData.currentUser.userId, showToast]
  );

  const handleLavaEliminatedLocal = useCallback(
    (round: number) => {
      showToast(
        `🔥 Bạn rơi xuống Dung Nham ở Vòng ${round} — cổ vũ các bạn còn lại nhé!`,
        3200
      );
      transportRef.current?.sendLavaEliminated({
        userId: roomData.currentUser.userId,
        fullName: roomData.currentUser.fullName,
        round,
      });
      setRoomState((prev) => {
        if (prev.activeGame?.kind !== "lava_floor") return prev;
        return {
          ...prev,
          activeGame: {
            ...prev.activeGame,
            eliminated: {
              ...prev.activeGame.eliminated,
              [roomData.currentUser.userId]: {
                name: roomData.currentUser.fullName,
                round,
              },
            },
          },
        };
      });
    },
    [roomData.currentUser.fullName, roomData.currentUser.userId, showToast]
  );

  const handleTurfPaintLocal = useCallback(
    (tileIds: string[], team: TeamSide) => {
      classroomAudio.play("gem_pickup");
      transportRef.current?.sendTurfPaint({
        tileIds,
        team,
        userId: roomData.currentUser.userId,
        fullName: roomData.currentUser.fullName,
      });
      setRoomState((prev) => {
        if (prev.activeGame?.kind !== "turf_war") return prev;
        return {
          ...prev,
          activeGame: applyTurfPaint(
            prev.activeGame,
            tileIds,
            team,
            roomData.currentUser.userId,
            roomData.currentUser.fullName
          ),
        };
      });
    },
    [roomData.currentUser.fullName, roomData.currentUser.userId]
  );

  const handleFlagActionLocal = useCallback(
    (pkt: FlagActionPacket) => {
      if (pkt.action === "score") classroomAudio.play("goal");
      else if (pkt.action === "pickup") classroomAudio.play("gem_pickup");
      else classroomAudio.play("spark_hit");
      transportRef.current?.sendFlagAction(pkt);
      if (pkt.action === "score") {
        showToast(
          `🏆 ĐỈNH CAO! ${pkt.fullName} ghi điểm cho ${TEAM_META[pkt.scoringTeam].name}!`,
          3500
        );
      } else if (pkt.action === "pickup") {
        showToast(
          `🏃 Đã cướp được cờ ${TEAM_META[pkt.flagTeam].name} — chạy nhanh về căn cứ nhà!`,
          2800
        );
      } else if (pkt.taggerName) {
        showToast(
          `🛡️ ${pkt.taggerName} đã trả cờ ${TEAM_META[pkt.flagTeam].name} về căn cứ!`,
          2200
        );
      }
      setRoomState((prev) => {
        if (prev.activeGame?.kind !== "capture_flag") return prev;
        const next = applyCaptureFlagEvent(prev.activeGame, pkt);
        return {
          ...prev,
          fireworksAt: next.status === "finished" ? Date.now() : prev.fireworksAt,
          activeGame: next,
        };
      });
    },
    [showToast]
  );

  const handleAvatarApplied = (next: AvatarConfig) => {
    setMyAvatar(next);
    selfPlayerRef.current.avatar = next;
    transportRef.current?.updatePresence({
      userId: roomData.currentUser.userId,
      fullName: roomData.currentUser.fullName,
      role: roomData.currentUser.role,
      zone: effectiveZone,
      avatar: next,
      badgeTitle: roomData.currentUser.unlocks.badgeTitle,
      x: selfPlayerRef.current.x,
      z: selfPlayerRef.current.z,
      yaw: selfPlayerRef.current.yaw,
    });
  };

  const activeExpoProject: ClassroomProjectItem | null = activeExpoProjectId
    ? roomData.projects.find((p) => p.id === activeExpoProjectId) ?? null
    : null;

  const isLockedForStudent = !isTeacher && roomState.mode === "locked";
  const inputBlocked =
    isLockedForStudent ||
    avatarStudioOpen ||
    whiteboardOpen ||
    vscodeOpen ||
    Boolean(activeDeskSeatId) ||
    Boolean(arcadeModal) ||
    pvpOpen ||
    soccer357Open ||
    passportOpen ||
    Boolean(activeNpcId) ||
    Boolean(activeSeatActivityId) ||
    helpOpen ||
    Boolean(activeExpoProject) ||
    Boolean(capturedPhotoUrl);

  const selfSeatedAt =
    onlinePlayers.find((p) => p.userId === roomData.currentUser.userId)
      ?.seatedAt ?? null;
  const isSeatedAtComputerDesk = Boolean(
    selfSeatedAt?.startsWith("seat-desk-")
  );
  const currentDeskLabel =
    layout.seats.find((s) => s.id === selfSeatedAt)?.label ?? "Bàn máy tính";
  const seatedDeskStation = isSeatedAtComputerDesk
    ? getDeskStationBySeatId(selfSeatedAt)
    : null;
  const activeDeskStation = activeDeskSeatId
    ? getDeskStationBySeatId(activeDeskSeatId)
    : null;
  const activeDeskNumber = activeDeskSeatId
    ? getDeskNumberFromSeatId(activeDeskSeatId)
    : 1;
  const seatedActivity = getSeatActivity(selfSeatedAt);
  const seatedArcadeMachine = getArcadeMachineBySeatId(selfSeatedAt);
  const activeSeatActivity = getSeatActivity(activeSeatActivityId);
  const activeSeatActivityLabel =
    layout.seats.find((s) => s.id === activeSeatActivityId)?.label ??
    currentDeskLabel;

  const arcadeTopChampion = useMemo(() => {
    const list = computeOverallSessionChampions(sessionLeaderboard);
    if (list.length === 0) return null;
    return `👑 ${list[0].fullName}: ${list[0].totalPoints}đ`;
  }, [sessionLeaderboard]);

  const canSwitchZones =
    !roomState.activeGame &&
    roomState.photoBoothCountdown === null &&
    (isTeacher ||
      (roomState.mode !== "focus_code" && roomState.mode !== "demo_day"));

  const teleportToCityDistrict = useCallback(
    (districtId: CityDistrictId) => {
      if (!canSwitchZones) return;
      if (selectedZone !== "city") {
        setSelectedZone("city");
      }
      const meta =
        CITY_DISTRICTS.find((d) => d.id === districtId) ?? CITY_DISTRICTS[0];
      const pt = getCityDistrictSpawnPoint(
        districtId,
        roomData.currentUser.userId
      );
      setActiveDistrict(districtId);
      setShowRoomPicker(false);
      commandApiRef.current?.teleportSelf(pt.x, pt.z, pt.yaw, null, "city");
      classroomAudio.play("step");
      showToast(`🧭 Đã đến: ${meta.emoji} ${meta.label}`, 2200);
    },
    [canSwitchZones, roomData.currentUser.userId, selectedZone, showToast]
  );

  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-slate-950 select-none">
      {/* 3D CANVAS TOÀN MÀN HÌNH (>90% KHÔNG GIAN THOÁNG ĐẸP) */}
      <div className="relative h-full w-full">
        <ClassroomCanvas
          roomData={roomData}
          zone={effectiveZone}
          layout={layout}
          roomState={roomState}
          cameraMode={cameraMode}
          graphicsQuality={graphicsQuality}
          tvMode={tvMode}
          isDriving={isDriving}
          vehicleId={passport.selectedVehicle}
          openDoors={openDoors}
          collectedCrystals={passport.collectedCrystals}
          inputBlocked={inputBlocked}
          focusUserId={focusUserId}
          selfPlayerRef={selfPlayerRef}
          remotePlayersRef={remotePlayersRef}
          remoteTargetsRef={remoteTargetsRef}
          soccerBallRef={soccerBallRef}
          sparksRef={sparksRef}
          whiteboardStrokes={whiteboardStrokes}
          lofiPlaying={lofiOn}
          arcadeChampionLabel={arcadeTopChampion}
          commandApiRef={commandApiRef}
          onEmitMove={(pkt) => transportRef.current?.sendMove(pkt)}
          onEmitBall={(ball) => transportRef.current?.sendBallState(ball)}
          onEmitSpark={(spark) => transportRef.current?.sendSpark(spark)}
          onBossHit={handleBossHitLocal}
          onClaimGem={handleClaimGemLocal}
          onLavaEliminated={handleLavaEliminatedLocal}
          onTurfPaint={handleTurfPaintLocal}
          onFlagAction={handleFlagActionLocal}
          onSparkHitPlayer={(attacker) =>
            showToast(`✨ Bạn vừa bị ${attacker} bắn tia pháo hoa Luma!`, 1800)
          }
          onLaserHit={() =>
            showToast("⚡ Trúng tia Laser Boss! Bấm Space nhảy qua nhé!", 2000)
          }
          onTurboActivated={() => showToast("🚀 SÀN TĂNG TỐC TURBO!", 1400)}
          onNearestInteractable={setNearestHint}
          onOpenProject={(pid) => setActiveExpoProjectId(pid)}
          onOpenWhiteboard={() => setWhiteboardOpen(true)}
          onOpenDeskIde={(seatId) => openDeskStation(seatId)}
          onVendingDrink={handleVendingDrink}
          onBookshelfTip={handleBookshelfTip}
          onToggleJukebox={handleToggleJukebox}
          onTakeBoba={() => {
            triggerEmote("boba");
            showToast("🧋 Đã lấy ly trà sữa mát lạnh!");
          }}
          onLibraryKiosk={handleLibraryKiosk}
          onAiCore={handleAiCore}
          onCoffeeBar={handleCoffeeBar}
          onPopcornStand={handlePopcornStand}
          onKoiPond={handleKoiPond}
          onSelectArcadeMachine={(mId) =>
            openArcadeMachine(mId, ARCADE_MACHINE_BY_ID[mId].seatId)
          }
          onOpenHallOfFame={() =>
            openArcadeMachine("turbo_racer", undefined, true)
          }
          onFountainWish={handleFountainWish}
          onIceCreamCart={handleIceCreamCart}
          onPoolBar={handlePoolBar}
          onOpenSoccerBoard={handleOpenSoccerBoard}
          onToggleDoor={handleToggleDoor}
          onTalkNpc={handleTalkNpc}
          onTakeBusStop={handleTakeBusStop}
          onCollectCrystal={handleCollectCrystal}
          onSwimmingStarted={() => advanceCityQuest("outdoor_sport")}
          onCodeFreezeCaught={() =>
            showToast("🔴 Bạn vừa nhúc nhích lúc Đèn Đỏ — về lại vạch xuất phát!")
          }
          onCodeFreezeFinish={() =>
            showToast("🏆 Tuyệt vời! Em đã về đích Đèn Đỏ – Đèn Xanh!")
          }
          onGoalScored={(kicker) => {
            advanceCityQuest("outdoor_sport");
            showToast(`⚽ VÀO RỒI!! Cú sút siêu phẩm của ${kicker}!`, 3500);
          }}
          onPlayerPositionsTick={setOnlinePlayers}
          onSceneReady={() => setSceneReady(true)}
          onSelectPlayer={(uid) => {
            if (uid === roomData.currentUser.userId) return;
            setFocusUserId(uid);
            window.setTimeout(() => setFocusUserId(null), 3500);
          }}
        />
      </div>

      {/* Màn hình chờ mượt mà cho tới khi WebGL vẽ xong khung hình 3D đầu tiên */}
      {!sceneReady && (
        <Room3DLoadingScreen
          classCode={roomData.classCode}
          stageLabel="Đang hoàn tất khung hình Thành phố 3D đầu tiên..."
        />
      )}

      {/* Màn che khóa phòng cho Học viên */}
      {isLockedForStudent && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/88 p-6 text-center text-white backdrop-blur-md">
          <div className="max-w-md space-y-4 rounded-3xl border border-white/15 bg-slate-900 p-7 shadow-2xl">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-300">
              <Lock className="size-7" />
            </div>
            <h2 className="text-xl font-bold">Phòng lớp 3D đang tạm đóng</h2>
            <p className="text-sm text-slate-300">
              Thầy giáo đang tạm khóa phòng trong giờ học/kiểm tra. Khi thầy mở lại em sẽ vào ngay!
            </p>
            <Button
              asChild
              variant="outline"
              className="rounded-full border-white/20 text-white"
            >
              <Link href={roomData.backHref}>
                <ArrowLeft className="size-4" />
                Quay lại lớp {roomData.classCode}
              </Link>
            </Button>
          </div>
        </div>
      )}

      {/* ===================== TOP HUD TỐI GIẢN (<10% MÀN HÌNH) ===================== */}
      {!tvMode ? (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-3">
          {/* Góc trên-trái: 1 thanh pill hợp nhất cực gọn + Bản đồ Radar Thành phố */}
          <div className="flex flex-col items-start gap-2">
          <div className="pointer-events-auto relative flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/75 p-1 text-xs text-white shadow-lg backdrop-blur-md">
            <Link
              href={roomData.backHref}
              title="Quay lại lớp"
              className="flex size-7 items-center justify-center rounded-full text-slate-200 hover:bg-white/15"
            >
              <ArrowLeft className="size-3.5" />
            </Link>
            <span className="px-1.5 font-bold">Lớp {roomData.classCode}</span>
            <span className="hidden rounded-full bg-teal-500/20 px-2 py-0.5 text-[11px] font-semibold text-teal-200 sm:inline">
              {effectiveZone === "city"
                ? `🏙️ ${
                    CITY_DISTRICTS.find((d) => d.id === activeDistrict)
                      ?.shortLabel ?? "Thành phố"
                  }`
                : ZONE_META[effectiveZone].short}
            </span>
            {effectiveZone === "city" && (
              <button
                type="button"
                onClick={() => setShowMinimap((v) => !v)}
                title="Ẩn / Hiện Bản đồ Radar Thành phố (Phím M)"
                className={`flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold transition-colors ${
                  showMinimap
                    ? "bg-teal-500/30 text-teal-100"
                    : "bg-white/10 text-slate-300 hover:bg-white/20"
                }`}
              >
                <Compass className="size-3" />
                <span className="hidden md:inline">Bản đồ</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setShowRoster((v) => !v);
                setShowSettingsMenu(false);
              }}
              className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold hover:bg-white/20"
            >
              <span
                className={`size-2 rounded-full ${
                  connectionStatus === "connected"
                    ? "bg-emerald-400"
                    : connectionStatus === "connecting"
                      ? "bg-amber-400"
                      : "bg-rose-400"
                }`}
              />
              <Users className="size-3" />
              <span>{onlinePlayers.length}</span>
            </button>

            {showRoster && (
              <div className="absolute top-11 left-0 w-64 rounded-2xl border border-white/15 bg-slate-950/95 p-2 text-xs text-white shadow-2xl backdrop-blur-md">
                <div className="px-2 py-1 text-[11px] font-semibold text-slate-400">
                  Thành viên đang online ({onlinePlayers.length}/{roomData.roster.length}):
                </div>
                <div className="max-h-60 space-y-1 overflow-y-auto">
                  {onlinePlayers.map((p) => (
                    <button
                      key={p.userId}
                      type="button"
                      onClick={() => {
                        if (canSwitchZones && p.zone !== effectiveZone && p.zone !== "arena") {
                          setSelectedZone(p.zone);
                        }
                        setFocusUserId(
                          p.userId === roomData.currentUser.userId
                            ? null
                            : p.userId
                        );
                        setShowRoster(false);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left hover:bg-white/10"
                    >
                      <span className="truncate font-semibold">
                        {p.role === "teacher" ? "👑 " : "• "}
                        {p.fullName}
                      </span>
                      <span className="ml-2 shrink-0 text-[10px] text-slate-400">
                        {p.emote === "raise_hand" ? "🙋" : ZONE_META[p.zone].short}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 🗺️ BẢN ĐỒ RADAR THÀNH PHỐ TRỰC TIẾP (Click biểu tượng khu phố để bay tới ngay, thấy chấm bạn bè trực tiếp!) */}
          {effectiveZone === "city" && showMinimap && (
            <div className="pointer-events-auto relative hidden h-[132px] w-[178px] overflow-hidden rounded-2xl border border-white/15 bg-slate-950/82 shadow-2xl backdrop-blur-md sm:block">
              <div className="absolute inset-x-0 top-1/2 h-2.5 -translate-y-1/2 bg-slate-700/80" />
              <div className="absolute top-0 bottom-1/2 left-1/2 w-2.5 -translate-x-1/2 bg-slate-700/80" />
              <div className="absolute top-1/2 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-300/60 bg-cyan-500/30" />

              {[
                { id: "academy" as CityDistrictId, emoji: "🏫", left: "22%", top: "24%", title: "Tòa Học viện · Thư viện · Lab AI" },
                { id: "arcade_downtown" as CityDistrictId, emoji: "🕹️", left: "68%", top: "24%", title: "Phố Game Arcade & Cafe" },
                { id: "expo_stage" as CityDistrictId, emoji: "🚀", left: "88%", top: "26%", title: "Triển lãm & Sân khấu" },
                { id: "central_park" as CityDistrictId, emoji: "🌳", left: "22%", top: "76%", title: "Công viên · Hồ Koi · Guitar" },
                { id: "soccer_stadium" as CityDistrictId, emoji: "⚽", left: "50%", top: "80%", title: "Sân Vận Động Bóng Đá 3-5-7" },
                { id: "beach_pool" as CityDistrictId, emoji: "🏊", left: "80%", top: "76%", title: "Hồ Bơi Resort Bờ Biển" },
              ].map((pin) => (
                <button
                  key={pin.id}
                  type="button"
                  title={`Bay tới: ${pin.title}`}
                  onClick={() => teleportToCityDistrict(pin.id)}
                  style={{ left: pin.left, top: pin.top }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 rounded-md bg-slate-900/85 px-1 py-0.5 text-[11px] leading-none shadow transition-transform hover:scale-125 hover:bg-teal-600"
                >
                  {pin.emoji}
                </button>
              ))}

              {onlinePlayers
                .filter((p) => p.zone === "city")
                .map((p) => {
                  const cb = ZONE_BOUNDS.city;
                  const nx = Math.max(
                    4,
                    Math.min(96, ((p.x - cb.minX) / (cb.maxX - cb.minX)) * 100)
                  );
                  const nz = Math.max(
                    5,
                    Math.min(95, ((p.z - cb.minZ) / (cb.maxZ - cb.minZ)) * 100)
                  );
                  const isMe = p.userId === roomData.currentUser.userId;
                  return (
                    <span
                      key={p.userId}
                      title={p.fullName}
                      style={{ left: `${nx}%`, top: `${nz}%` }}
                      className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${
                        isMe
                          ? "z-10 size-2.5 bg-cyan-300 ring-2 ring-white"
                          : p.role === "teacher"
                            ? "size-2 bg-amber-400 ring-1 ring-slate-950"
                            : "size-2 bg-emerald-400"
                      }`}
                    />
                  );
                })}
            </div>
          )}
          </div>

          {/* Góc trên-phải: Nhiệm vụ & Gara Xe · Đấu 1v1 · Hướng dẫn · Nhân vật · Tiện ích */}
          <div className="pointer-events-auto flex items-start gap-1.5">
            <Button
              size="xs"
              variant="ghost"
              onClick={() => setPassportOpen(true)}
              title="Hộ chiếu Thành phố: 6 Nhiệm vụ học tập & Gara 4 Xe Đô Thị (Phím Q)"
              className="gap-1.5 rounded-full border border-cyan-400/40 bg-slate-950/82 text-cyan-200 backdrop-blur-md hover:bg-slate-900 hover:text-white"
            >
              <Trophy className="size-3.5 text-cyan-300" />
              <span className="hidden sm:inline">Nhiệm vụ</span>
              <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                🪙 {passport.coins}
              </span>
            </Button>

            <Button
              size="xs"
              variant="ghost"
              onClick={openPvpLobby}
              title="Thách đấu 1v1 trực tiếp với bạn cùng lớp (0 lưu DB)"
              className="gap-1.5 rounded-full border border-amber-400/35 bg-slate-950/80 text-amber-200 backdrop-blur-md hover:bg-slate-900 hover:text-white"
            >
              <Swords className="size-3.5 text-amber-300" />
              <span className="hidden sm:inline">Đấu 1v1</span>
            </Button>

            <Button
              size="xs"
              variant="ghost"
              onClick={() => setHelpOpen(true)}
              title="Bảng hướng dẫn phím & luật chơi (Phím H)"
              className="gap-1.5 rounded-full border border-white/15 bg-slate-950/75 text-teal-200 backdrop-blur-md hover:bg-slate-900 hover:text-white"
            >
              <HelpCircle className="size-3.5" />
              <span className="hidden sm:inline">Hướng dẫn</span>
            </Button>

            <Button
              size="xs"
              variant="ghost"
              onClick={() => {
                const nextTime: TimeOfDay =
                  roomState.timeOfDay === "morning"
                    ? "sunset"
                    : roomState.timeOfDay === "sunset"
                      ? "studio_night"
                      : "morning";
                if (isTeacher) {
                  broadcastRoomState((p) => ({ ...p, timeOfDay: nextTime }));
                } else {
                  setRoomState((p) => ({ ...p, timeOfDay: nextTime }));
                }
                showToast(
                  nextTime === "sunset"
                    ? "🌅 Hoàng Hôn Vice (Golden Hour GTA)"
                    : nextTime === "studio_night"
                      ? "🌃 Đêm Đô Thị Biển Neon"
                      : "☀️ Nắng Nhiệt Đới Trong Trẻo",
                  2200
                );
              }}
              title="Đổi thời tiết & ánh sáng mặt trời (Nắng Nhiệt Đới / Hoàng Hôn Vice / Đêm Neon)"
              className="gap-1.5 rounded-full border border-amber-300/30 bg-slate-950/75 text-amber-200 backdrop-blur-md hover:bg-slate-900 hover:text-white"
            >
              <Sun className="size-3.5" />
              <span className="hidden md:inline">
                {roomState.timeOfDay === "morning"
                  ? "Nắng Nhiệt Đới"
                  : roomState.timeOfDay === "sunset"
                    ? "Hoàng Hôn Vice"
                    : "Đêm Neon"}
              </span>
            </Button>

            <Button
              size="xs"
              onClick={() => setAvatarStudioOpen(true)}
              className="gap-1.5 rounded-full bg-teal-600/95 text-white shadow-md backdrop-blur-md hover:bg-teal-500"
            >
              <Palette className="size-3.5" />
              <span className="hidden sm:inline">Nhân vật</span>
            </Button>

            {/* Menu Tiện ích gom gọn tất cả cài đặt (Camera, Ánh sáng, Đồ họa, Bảng trắng, Âm thanh, TV) */}
            <div className="relative">
              <Button
                size="xs"
                variant="ghost"
                onClick={() => {
                  setShowSettingsMenu((v) => !v);
                  setShowRoster(false);
                }}
                className="gap-1.5 rounded-full border border-white/15 bg-slate-950/75 text-white backdrop-blur-md hover:bg-slate-900"
              >
                <Settings2 className="size-3.5" />
                <span className="hidden sm:inline">Tiện ích</span>
              </Button>

              {showSettingsMenu && (
                <div className="absolute top-10 right-0 w-60 space-y-1.5 rounded-2xl border border-white/15 bg-slate-950/95 p-2.5 text-xs text-white shadow-2xl backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() =>
                      setCameraMode((prev) =>
                        prev === "isometric"
                          ? "third_person"
                          : prev === "third_person"
                            ? "first_person"
                            : "isometric"
                      )
                    }
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 hover:bg-white/10"
                  >
                    <span className="flex items-center gap-2">
                      <Eye className="size-3.5 text-teal-300" />
                      Góc nhìn (C)
                    </span>
                    <span className="font-bold text-teal-200">
                      {cameraMode === "isometric"
                        ? "Isometric"
                        : cameraMode === "third_person"
                          ? "Thứ 3"
                          : "Thứ 1"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const nextTime: TimeOfDay =
                        roomState.timeOfDay === "morning"
                          ? "sunset"
                          : roomState.timeOfDay === "sunset"
                            ? "studio_night"
                            : "morning";
                      if (isTeacher) {
                        broadcastRoomState((p) => ({ ...p, timeOfDay: nextTime }));
                      } else {
                        setRoomState((p) => ({ ...p, timeOfDay: nextTime }));
                      }
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 hover:bg-white/10"
                  >
                    <span className="flex items-center gap-2">
                      <Sun className="size-3.5 text-amber-300" />
                      Ánh sáng
                    </span>
                    <span className="font-bold text-amber-200">
                      {roomState.timeOfDay === "morning"
                        ? "Nắng Nhiệt Đới"
                        : roomState.timeOfDay === "sunset"
                          ? "Hoàng Hôn Vice"
                          : "Đêm Neon"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const idx = MAP_THEME_OPTIONS.findIndex(
                        (t) => t.id === roomState.mapTheme
                      );
                      const nextTheme =
                        MAP_THEME_OPTIONS[(idx + 1) % MAP_THEME_OPTIONS.length];
                      if (isTeacher) {
                        broadcastRoomState((p) => ({
                          ...p,
                          mapTheme: nextTheme.id,
                        }));
                      } else {
                        setRoomState((p) => ({
                          ...p,
                          mapTheme: nextTheme.id,
                        }));
                      }
                      showToast(
                        `${nextTheme.emoji} Đổi phong cách: ${nextTheme.label}`,
                        2200
                      );
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 hover:bg-white/10"
                  >
                    <span className="flex items-center gap-2">
                      <Palette className="size-3.5 text-cyan-300" />
                      Phong cách ({MAP_THEME_OPTIONS.length})
                    </span>
                    <span className="font-bold text-cyan-200">
                      {MAP_THEME_OPTIONS.find((t) => t.id === roomState.mapTheme)
                        ?.shortLabel ?? "Gỗ Sồi"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setGraphicsQuality((q) => nextGraphicsQuality(q))
                    }
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 hover:bg-white/10"
                  >
                    <span className="flex items-center gap-2">
                      <SlidersHorizontal className="size-3.5 text-emerald-300" />
                      Đồ họa 3D
                    </span>
                    <span className="font-bold text-emerald-200">
                      {getGraphicsPresetConfig(graphicsQuality).badgeEmoji}{" "}
                      {getGraphicsPresetConfig(graphicsQuality).shortLabel}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setWhiteboardOpen(true);
                      setShowSettingsMenu(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 hover:bg-white/10"
                  >
                    <span className="flex items-center gap-2">
                      <PenTool className="size-3.5 text-sky-300" />
                      Bảng trắng 3D
                    </span>
                    <span className="text-slate-400">Mở</span>
                  </button>

                  <div className="my-1 h-px bg-white/10" />

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !muted;
                        setMuted(next);
                        classroomAudio.setMuted(next);
                      }}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-white/8 py-1.5 font-semibold hover:bg-white/15"
                    >
                      {muted ? (
                        <VolumeX className="size-3.5 text-rose-400" />
                      ) : (
                        <Volume2 className="size-3.5 text-emerald-300" />
                      )}
                      <span>{muted ? "Tắt tiếng" : "Âm thanh"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const next = !lofiOn;
                        setLofiOn(next);
                        classroomAudio.setLofi(next);
                      }}
                      className={`flex items-center justify-center gap-1.5 rounded-xl py-1.5 font-semibold ${
                        lofiOn
                          ? "bg-emerald-500/25 text-emerald-200"
                          : "bg-white/8 text-slate-300 hover:bg-white/15"
                      }`}
                    >
                      <Music className="size-3.5" />
                      <span>Lofi</span>
                    </button>
                  </div>

                  {isTeacher && (
                    <button
                      type="button"
                      onClick={() => {
                        setTvMode(true);
                        setShowSettingsMenu(false);
                      }}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500/20 py-1.5 font-bold text-amber-200 hover:bg-amber-500/35"
                    >
                      <Monitor className="size-3.5" />
                      Chế độ Chiếu TV
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Bảng Điều khiển Giáo viên mặc định THU GỌN ngay góc trên phải */}
            {isTeacher && (
              <TeacherCommandBar
                roomState={roomState}
                players={onlinePlayers}
                projects={roomData.projects}
                isGeneratingQuiz={isGeneratingQuiz}
                onSetMode={(mode: RoomMode) =>
                  broadcastRoomState((p) => ({ ...p, mode }))
                }
                onSetMapTheme={(mapTheme: MapThemeId) =>
                  broadcastRoomState((p) => ({ ...p, mapTheme }))
                }
                onToggleFreeChat={() =>
                  broadcastRoomState((p) => ({
                    ...p,
                    freeChatEnabled: !p.freeChatEnabled,
                  }))
                }
                onGatherClass={() => {
                  classroomAudio.play("bell");
                  broadcastRoomState((p) => ({ ...p, gatherPulseAt: Date.now() }));
                }}
                onTriggerFireworks={() => {
                  classroomAudio.play("fireworks");
                  broadcastRoomState((p) => ({ ...p, fireworksAt: Date.now() }));
                }}
                onRingBell={() => {
                  classroomAudio.play("bell");
                  broadcastRoomState((p) => ({ ...p, bellPulseAt: Date.now() }));
                }}
                onFocusRaisedHand={() => {
                  const raised = onlinePlayers.find(
                    (p) => p.emote === "raise_hand" && p.role === "student"
                  );
                  if (!raised) {
                    showToast("Hiện chưa có học viên nào giơ tay.");
                    return;
                  }
                  if (raised.zone !== effectiveZone && raised.zone !== "arena") {
                    setSelectedZone(raised.zone);
                  }
                  setFocusUserId(raised.userId);
                  showToast(`🔦 Đang lia camera tới ${raised.fullName}`);
                  window.setTimeout(() => setFocusUserId(null), 4500);
                }}
                onSpinSpotlight={handleSpinSpotlight}
                onSplitTeams={(count) => {
                  if (!count) {
                    broadcastRoomState((p) => ({ ...p, randomGroups: null }));
                    return;
                  }
                  const stuIds = sortRosterIds(
                    roomData.roster.map((r) => ({
                      userId: r.userId,
                      role: r.role,
                    }))
                  );
                  const groups = assignRandomTeams(stuIds, count, Date.now());
                  classroomAudio.play("quiz_win");
                  showToast(
                    `🎯 Đã chia ngẫu nhiên thành ${count} Đội A–${["A", "B", "C", "D"][count - 1]}!`
                  );
                  broadcastRoomState((p) => ({
                    ...p,
                    randomGroups: groups,
                    groupCount: count,
                  }));
                }}
                onPresentProject={(project) => {
                  if (!project) {
                    broadcastRoomState((p) => ({
                      ...p,
                      presenterUserId: null,
                      presentationProjectId: null,
                    }));
                    return;
                  }
                  classroomAudio.play("fireworks");
                  broadcastRoomState((p) => ({
                    ...p,
                    mode: "demo_day",
                    presenterUserId: project.studentId,
                    presentationProjectId: project.id,
                    spotlightUserId: project.studentId,
                  }));
                }}
                onStartQuizAi={handleStartQuizAi}
                onAdvanceQuiz={handleAdvanceQuiz}
                onStartBossRaid={handleStartBossRaid}
                onStartTurfWar={handleStartTurfWar}
                onStartCaptureFlag={handleStartCaptureFlag}
                onStartLavaFloor={handleStartLavaFloor}
                onStartGemRush={handleStartGemRush}
                onStartCodeFreeze={handleStartCodeFreeze}
                onToggleCodeFreezeLight={handleToggleCodeFreezeLight}
                onStopMiniGame={() =>
                  broadcastRoomState((p) => ({ ...p, activeGame: null }))
                }
                onStartPhotoBooth={handleStartPhotoBooth}
              />
            )}
          </div>
        </div>
      ) : (
        <div className="fixed top-3 right-3 z-30">
          <Button
            size="sm"
            onClick={() => setTvMode(false)}
            className="gap-1.5 rounded-full border border-white/20 bg-slate-950/80 text-white backdrop-blur-md hover:bg-slate-900"
          >
            <Camera className="size-4" />
            Thoát chế độ TV (Esc)
          </Button>
        </div>
      )}

      {/* THẺ LỜI MỜI SONG ĐẤU 1v1 ĐẾN (REALTIME) */}
      {incomingPvpInvite && (
        <div className="pointer-events-auto fixed top-16 left-1/2 z-40 flex w-[420px] max-w-[94vw] -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-amber-300/60 bg-slate-950/95 px-4 py-3 text-xs text-white shadow-2xl backdrop-blur-md">
          <div className="space-y-0.5">
            <div className="font-black text-amber-300">
              ⚔️ LỜI THÁCH ĐẤU 1v1 TRỰC TIẾP!
            </div>
            <div className="text-slate-200">
              <span className="font-bold text-white">
                {incomingPvpInvite.hostName}
              </span>{" "}
              mời bạn đấu{" "}
              <span className="font-bold text-teal-300">
                {PVP_GAME_MODES.find((m) => m.id === incomingPvpInvite.gameKind)
                  ?.shortName ?? "1v1"}
              </span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              size="xs"
              onClick={() => {
                const inv = incomingPvpInvite;
                setIncomingPvpInvite(null);
                setActiveDeskSeatId(null);
                setArcadeModal(null);
                setVscodeOpen(false);
                setActiveSeatActivityId(null);
                setSoccer357Open(false);
                setPvpMatch(
                  createInitialPvpMatch({
                    matchId: inv.matchId,
                    gameKind: inv.gameKind,
                    seed: inv.seed,
                    hostId: inv.hostId,
                    hostName: inv.hostName,
                    guestId: inv.guestId,
                    guestName: inv.guestName,
                    status: "active",
                  })
                );
                setPvpOpen(true);
                transportRef.current?.sendPvpPacket({
                  action: "accept",
                  matchId: inv.matchId,
                  gameKind: inv.gameKind,
                  seed: inv.seed,
                  hostId: inv.hostId,
                  hostName: inv.hostName,
                  guestId: inv.guestId,
                  guestName: inv.guestName,
                });
              }}
              className="bg-emerald-500 font-bold text-slate-950 hover:bg-emerald-400"
            >
              Chấp nhận
            </Button>
            <Button
              size="xs"
              variant="ghost"
              onClick={() => {
                const inv = incomingPvpInvite;
                setIncomingPvpInvite(null);
                transportRef.current?.sendPvpPacket({
                  action: "decline",
                  matchId: inv.matchId,
                  fromId: roomData.currentUser.userId,
                  fromName: roomData.currentUser.fullName,
                  toId: inv.hostId,
                });
              }}
              className="text-slate-300 hover:bg-white/10"
            >
              Để sau
            </Button>
          </div>
        </div>
      )}

      {/* MINI-GAME & PHOTO BOOTH OVERLAY */}
      <MiniGameOverlay
        activeGame={roomState.activeGame}
        photoBoothCountdown={roomState.photoBoothCountdown}
        capturedPhotoUrl={capturedPhotoUrl}
        classCode={roomData.classCode}
        toastBanner={toastBanner}
        onClosePhoto={() => setCapturedPhotoUrl(null)}
      />

      {/* ===================== BOTTOM MINI DOCK (<5% CHIỀU CAO) ===================== */}
      {!tvMode && !isLockedForStudent && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2 p-3">
          {/* Nút tương tác [E]: khi ngồi bàn máy hiện nút Mở đúng Game/App của máy đó + VS Code + Đứng dậy */}
          {isSeatedAtComputerDesk && seatedDeskStation ? (
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => openDeskStation(selfSeatedAt ?? undefined)}
                style={{ backgroundColor: seatedDeskStation.accentHex }}
                className="flex items-center gap-2 rounded-full border border-white/30 px-4 py-1.5 text-xs font-bold text-white shadow-xl backdrop-blur-md transition-transform hover:scale-105"
              >
                <span>{seatedDeskStation.emoji}</span>
                <span>Mở {seatedDeskStation.shortName}</span>
                <span className="rounded-md bg-black/25 px-1.5 py-0.5 font-mono text-[11px]">
                  E
                </span>
              </button>
              {seatedDeskStation.id !== "vscode" && (
                <button
                  type="button"
                  onClick={() => openDeskStation(selfSeatedAt ?? undefined, true)}
                  className="flex items-center gap-1.5 rounded-full border border-sky-300/60 bg-[#007ACC] px-3 py-1.5 text-xs font-bold text-white shadow-lg backdrop-blur-md hover:bg-[#0b8ce0]"
                >
                  <Code2 className="size-3.5" />
                  <span>VS Code</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => commandApiRef.current?.standUp()}
                className="rounded-full border border-white/20 bg-slate-950/85 px-3.5 py-1.5 text-xs font-semibold text-slate-200 shadow-lg backdrop-blur-md hover:bg-slate-900"
              >
                Đứng dậy
              </button>
            </div>
          ) : seatedArcadeMachine ? (
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() =>
                  openArcadeMachine(
                    seatedArcadeMachine.id,
                    seatedArcadeMachine.seatId
                  )
                }
                style={{ backgroundColor: seatedArcadeMachine.accentHex }}
                className="flex items-center gap-2 rounded-full border border-white/30 px-4 py-1.5 text-xs font-bold text-white shadow-xl backdrop-blur-md transition-transform hover:scale-105"
              >
                <span>{seatedArcadeMachine.emoji}</span>
                <span>Chơi {seatedArcadeMachine.shortName}</span>
                <span className="rounded-md bg-black/25 px-1.5 py-0.5 font-mono text-[11px]">
                  E
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  openArcadeMachine(seatedArcadeMachine.id, undefined, true)
                }
                className="flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-500/90 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-lg backdrop-blur-md hover:bg-amber-400"
              >
                <span>🏆 Kho 24 Game</span>
              </button>
              <button
                type="button"
                onClick={() => commandApiRef.current?.standUp()}
                className="rounded-full border border-white/20 bg-slate-950/85 px-3.5 py-1.5 text-xs font-semibold text-slate-200 shadow-lg backdrop-blur-md hover:bg-slate-900"
              >
                Đứng dậy
              </button>
            </div>
          ) : selfSeatedAt?.startsWith("seat-soccer-") ? (
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleOpenSoccerBoard}
                className="flex items-center gap-2 rounded-full border border-emerald-300/50 bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white shadow-xl backdrop-blur-md transition-transform hover:scale-105 hover:bg-emerald-500"
              >
                <span>⚽</span>
                <span>Mở Đá Banh 3-5-7</span>
                <span className="rounded-md bg-black/25 px-1.5 py-0.5 font-mono text-[11px]">
                  E
                </span>
              </button>
              <button
                type="button"
                onClick={() => commandApiRef.current?.standUp()}
                className="rounded-full border border-white/20 bg-slate-950/85 px-3.5 py-1.5 text-xs font-semibold text-slate-200 shadow-lg backdrop-blur-md hover:bg-slate-900"
              >
                Đứng dậy
              </button>
            </div>
          ) : selfSeatedAt && seatedActivity ? (
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setActiveSeatActivityId(selfSeatedAt)}
                style={{ backgroundColor: seatedActivity.accentHex }}
                className="flex items-center gap-2 rounded-full border border-white/30 px-4 py-1.5 text-xs font-bold text-white shadow-xl backdrop-blur-md transition-transform hover:scale-105"
              >
                <span>{seatedActivity.emoji}</span>
                <span>{seatedActivity.actionLabel}</span>
                <span className="rounded-md bg-black/25 px-1.5 py-0.5 font-mono text-[11px]">
                  E
                </span>
              </button>
              <button
                type="button"
                onClick={() => commandApiRef.current?.standUp()}
                className="rounded-full border border-white/20 bg-slate-950/85 px-3.5 py-1.5 text-xs font-semibold text-slate-200 shadow-lg backdrop-blur-md hover:bg-slate-900"
              >
                Đứng dậy
              </button>
            </div>
          ) : (nearestHint || selfSeatedAt) && (
            <button
              type="button"
              onClick={handleInteract}
              className="pointer-events-auto flex items-center gap-2 rounded-full border border-teal-300/60 bg-teal-600/95 px-4 py-1.5 text-xs font-bold text-white shadow-xl backdrop-blur-md transition-transform hover:scale-105"
            >
              <span className="rounded-md bg-white/20 px-1.5 py-0.5 font-mono text-[11px]">
                E
              </span>
              <span>
                {selfSeatedAt && (!nearestHint || nearestHint.kind === "seat")
                  ? "Đứng dậy khỏi chỗ ngồi"
                  : nearestHint?.label}
              </span>
            </button>
          )}

          {/* Popover 9 Biểu cảm gọn gàng (chỉ mở khi bấm 😊) */}
          {showEmoteMenu && (
            <div className="pointer-events-auto grid grid-cols-3 gap-1.5 rounded-2xl border border-white/15 bg-slate-950/92 p-2.5 text-white shadow-2xl backdrop-blur-md">
              {EMOTE_LIST.map((em) => (
                <button
                  key={em.id}
                  type="button"
                  onClick={() => triggerEmote(em.id)}
                  className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium hover:border-teal-400 hover:bg-teal-500/25"
                >
                  <span className="text-base">{em.emoji}</span>
                  <span className="truncate">{em.label}</span>
                  <span className="ml-auto font-mono text-[10px] text-slate-400">
                    {em.hotkey}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Popover Chat & 8 Câu nói nhanh (chỉ mở khi bấm 💬 hoặc Enter) */}
          {showChatMenu && (
            <div className="pointer-events-auto w-[420px] max-w-[92vw] space-y-2 rounded-2xl border border-white/15 bg-slate-950/94 p-3 text-white shadow-2xl backdrop-blur-md">
              <div className="grid grid-cols-2 gap-1.5">
                {QUICK_PHRASES.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() => sendSpeech(phrase, true)}
                    className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-left text-[11px] font-medium hover:border-teal-400 hover:bg-teal-500/25"
                  >
                    {phrase}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendSpeech(chatInput);
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  autoFocus
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  maxLength={90}
                  placeholder={
                    roomState.freeChatEnabled || isTeacher
                      ? "Gõ lời nhắn vui gửi cả lớp..."
                      : "Chat tự do đang tắt (dùng câu nhanh ở trên)"
                  }
                  disabled={!roomState.freeChatEnabled && !isTeacher}
                  className="flex-1 rounded-xl border border-white/15 bg-white/8 px-3 py-1.5 text-xs text-white placeholder:text-slate-400 focus:border-teal-400 focus:outline-none"
                />
                <Button
                  type="submit"
                  size="icon-sm"
                  disabled={
                    !chatInput.trim() || (!roomState.freeChatEnabled && !isTeacher)
                  }
                  className="rounded-xl bg-teal-600 text-white hover:bg-teal-500"
                >
                  <Send className="size-3.5" />
                </Button>
              </form>
            </div>
          )}

          {/* Popover Bản đồ GPS 7 Khu Phố trong Thành Phố Liên Hoàn (không còn phòng lẻ!) */}
          {showRoomPicker && effectiveZone !== "arena" && (
            <div className="pointer-events-auto max-h-[72dvh] w-[580px] max-w-[95vw] overflow-y-auto rounded-2xl border border-white/15 bg-slate-950/94 p-3 text-white shadow-2xl backdrop-blur-md">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-xs font-bold text-teal-200">
                  🧭 GPS Thành Phố CodeLuma — Dịch chuyển nhanh tới các Khu phố (cả lớp chung 1 Thành phố!)
                </span>
                <button
                  type="button"
                  onClick={() => setShowRoomPicker(false)}
                  className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                  aria-label="Đóng bản đồ khu phố"
                >
                  <X className="size-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {CITY_DISTRICTS.map((dist) => {
                  const active =
                    effectiveZone === "city" && activeDistrict === dist.id;
                  return (
                    <button
                      key={dist.id}
                      type="button"
                      disabled={!canSwitchZones && !active}
                      onClick={() => teleportToCityDistrict(dist.id)}
                      className={`flex flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition-all ${
                        active
                          ? "border-teal-400 bg-teal-600/35 text-white shadow-sm"
                          : canSwitchZones
                            ? "border-white/10 bg-white/[0.04] text-slate-200 hover:border-teal-400/60 hover:bg-white/10"
                            : "cursor-not-allowed border-white/5 bg-white/[0.02] text-slate-500"
                      }`}
                    >
                      <span className="text-lg leading-none">{dist.emoji}</span>
                      <span className="text-xs font-bold leading-tight">
                        {dist.shortLabel}
                      </span>
                      <span className="line-clamp-2 text-[10px] leading-snug text-slate-400">
                        {dist.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Dải Dock đáy cực gọn: GPS Khu phố trên cùng 1 Thành phố + Nút Lái xe [V] + Sút bóng & Tương tác */}
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/80 p-1.5 text-xs text-white shadow-2xl backdrop-blur-md">
            {effectiveZone === "arena" ? (
              <span className="flex items-center gap-1.5 rounded-full bg-rose-500/25 px-3 py-1 font-bold text-rose-200">
                <Swords className="size-3.5" />
                Đấu trường 3D
              </span>
            ) : (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={!canSwitchZones}
                  onClick={() => teleportToCityDistrict("academy")}
                  className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 font-semibold transition-colors ${
                    activeDistrict === "academy"
                      ? "bg-teal-600 text-white shadow-sm"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <School className="size-3.5" />
                  <span>Học viện</span>
                </button>

                <button
                  type="button"
                  disabled={!canSwitchZones}
                  onClick={() => teleportToCityDistrict("arcade_downtown")}
                  className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 font-semibold transition-colors ${
                    activeDistrict === "arcade_downtown"
                      ? "bg-teal-600 text-white shadow-sm"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Gamepad2 className="size-3.5 text-cyan-300" />
                  <span>Phố Game</span>
                </button>

                <button
                  type="button"
                  disabled={!canSwitchZones}
                  onClick={() => teleportToCityDistrict("soccer_stadium")}
                  className={`hidden items-center gap-1 rounded-full px-2.5 py-1.5 font-semibold transition-colors md:flex ${
                    activeDistrict === "soccer_stadium"
                      ? "bg-teal-600 text-white shadow-sm"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span>⚽</span>
                  <span>Sân bóng</span>
                </button>

                <button
                  type="button"
                  disabled={!canSwitchZones}
                  onClick={() => teleportToCityDistrict("beach_pool")}
                  className={`hidden items-center gap-1 rounded-full px-2.5 py-1.5 font-semibold transition-colors md:flex ${
                    activeDistrict === "beach_pool"
                      ? "bg-teal-600 text-white shadow-sm"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span>🏊</span>
                  <span>Hồ bơi</span>
                </button>

                <button
                  type="button"
                  disabled={!canSwitchZones}
                  onClick={() => {
                    setShowRoomPicker((v) => !v);
                    setShowEmoteMenu(false);
                    setShowChatMenu(false);
                  }}
                  className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 font-semibold transition-colors ${
                    showRoomPicker
                      ? "bg-teal-500/35 text-teal-100 ring-1 ring-teal-400/60"
                      : "bg-white/10 text-slate-100 hover:bg-white/20"
                  }`}
                >
                  <LayoutGrid className="size-3.5 text-teal-300" />
                  <span>7 Khu phố</span>
                  <ChevronUp
                    className={`size-3 transition-transform ${
                      showRoomPicker ? "rotate-180" : ""
                    }`}
                  />
                </button>
              </div>
            )}

            <div className="mx-0.5 h-5 w-px bg-white/15" />

            <button
              type="button"
              onClick={() => {
                setShowEmoteMenu((v) => !v);
                setShowChatMenu(false);
                setShowRoomPicker(false);
              }}
              title="Biểu cảm 1–9"
              className={`flex size-8 items-center justify-center rounded-full transition-colors ${
                showEmoteMenu
                  ? "bg-teal-600 text-white"
                  : "bg-white/10 text-amber-200 hover:bg-white/20"
              }`}
            >
              <Smile className="size-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setShowChatMenu((v) => !v);
                setShowEmoteMenu(false);
                setShowRoomPicker(false);
              }}
              title="Trò chuyện nhanh (Enter)"
              className={`flex size-8 items-center justify-center rounded-full transition-colors ${
                showChatMenu
                  ? "bg-teal-600 text-white"
                  : "bg-white/10 text-sky-200 hover:bg-white/20"
              }`}
            >
              <MessageCircle className="size-4" />
            </button>

            <button
              type="button"
              onClick={() => commandApiRef.current?.triggerDash()}
              title="Lướt nhanh Dash (Shift)"
              className="flex size-8 items-center justify-center rounded-full bg-white/10 text-emerald-300 hover:bg-white/20"
            >
              <Wind className="size-4" />
            </button>

            {effectiveZone === "city" && (
              <button
                type="button"
                disabled={Boolean(selfSeatedAt)}
                onClick={() => {
                  if (selfSeatedAt) return;
                  const veh = CITY_VEHICLE_BY_ID[passport.selectedVehicle];
                  setIsDriving((prev) => {
                    const next = !prev;
                    classroomAudio.play("turbo");
                    showToast(
                      next
                        ? `${veh.emoji} Đã gọi ${veh.name} — WASD / Click để lướt trên phố!`
                        : "🚶 Đã cất phương tiện đi bộ",
                      2000
                    );
                    return next;
                  });
                }}
                title="Gọi / Cất Phương tiện Đô thị (Phím V · Đổi xe tại Nhiệm vụ [Q])"
                className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 font-bold transition-colors ${
                  isDriving && !selfSeatedAt
                    ? "bg-amber-500 text-slate-950 shadow"
                    : "bg-amber-500/20 text-amber-200 hover:bg-amber-500/35"
                }`}
              >
                <Car className="size-3.5" />
                <span className="hidden sm:inline">
                  {isDriving && !selfSeatedAt
                    ? CITY_VEHICLE_BY_ID[passport.selectedVehicle].emoji
                    : "Xe"}
                </span>
                <span className="font-mono text-[10px]">V</span>
              </button>
            )}

            {(effectiveZone === "city" || effectiveZone === "soccer_field") && (
              <button
                type="button"
                onClick={handleOpenSoccerBoard}
                title="Mở Sút Phạt 3-5-7 điểm & Chia kèo Sân 3 · 5 · 7"
                className="flex items-center gap-1 rounded-full bg-emerald-500/25 px-2.5 py-1.5 font-bold text-emerald-200 hover:bg-emerald-500/40"
              >
                <span>⚽</span>
                <span className="hidden lg:inline">3-5-7</span>
              </button>
            )}

            {(effectiveZone === "city" ||
              effectiveZone === "playground" ||
              effectiveZone === "arena" ||
              effectiveZone === "soccer_field") && (
              <button
                type="button"
                onClick={() => commandApiRef.current?.fireSpark()}
                title="Sút bóng căng trên sân 3-5-7 & Tia Luma (Phím F)"
                className="flex items-center gap-1 rounded-full bg-cyan-500/25 px-2.5 py-1.5 font-bold text-cyan-200 hover:bg-cyan-500/40"
              >
                <Zap className="size-3.5" />
                <span className="hidden lg:inline">Sút</span>
                <span className="font-mono text-[10px]">F</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mẹo phím tắt nhỏ góc dưới trái (tắt được bằng dấu ×) */}
      {!tvMode && !isLockedForStudent && showControlsHint && (
        <div className="pointer-events-auto fixed bottom-3 left-3 z-10 hidden items-center gap-2 rounded-full border border-white/10 bg-slate-950/60 px-3 py-1 text-[10px] text-slate-300 backdrop-blur-xs lg:flex">
          <Sparkles className="size-3 text-teal-300" />
          <span>WASD / Click đi · E mở cửa / hỏi NPC · Q nhiệm vụ & gara xe · V gọi xe · M bản đồ · H hướng dẫn</span>
          <button
            type="button"
            onClick={() => setShowControlsHint(false)}
            className="rounded-full p-0.5 text-slate-400 hover:text-white"
            aria-label="Ẩn gợi ý phím"
          >
            <X className="size-3" />
          </button>
        </div>
      )}

      {/* DIALOGS */}
      <AvatarStudioDialog
        open={avatarStudioOpen}
        classId={roomData.classId}
        role={roomData.currentUser.role}
        initialAvatar={myAvatar}
        unlocks={roomData.currentUser.unlocks}
        onClose={() => setAvatarStudioOpen(false)}
        onApplied={handleAvatarApplied}
      />

      <ExpoProjectDialog
        project={activeExpoProject}
        classId={roomData.classId}
        currentUserId={roomData.currentUser.userId}
        isTeacher={isTeacher}
        onClose={() => setActiveExpoProjectId(null)}
        onPresentOnStage={
          isTeacher
            ? (project) => {
                classroomAudio.play("fireworks");
                broadcastRoomState((p) => ({
                  ...p,
                  mode: "demo_day",
                  presenterUserId: project.studentId,
                  presentationProjectId: project.id,
                  spotlightUserId: project.studentId,
                }));
              }
            : undefined
        }
      />

      <VSCodeIdeDialog
        open={vscodeOpen}
        classId={roomData.classId}
        classCode={roomData.classCode}
        courseName={roomData.courseName}
        trackKey={roomData.trackKey}
        studentName={roomData.currentUser.fullName}
        deskLabel={currentDeskLabel}
        onClose={() => setVscodeOpen(false)}
        onShareResult={(fileName) => {
          sendSpeech(`💻 Em vừa chạy thành công ${fileName} trên VS Code!`, true);
          triggerEmote("done");
          showToast(`🎉 Đã khoe kết quả chạy ${fileName} với cả lớp!`);
        }}
        onChallengeCompleted={(title) => {
          triggerEmote("done");
          showToast(`🏆 Tuyệt đỉnh! Hoàn thành thử thách: ${title}`, 4000);
        }}
      />

      {activeDeskSeatId && activeDeskStation && (
        <DeskStationDialog
          key={activeDeskSeatId}
          open={Boolean(activeDeskSeatId)}
          deskNumber={activeDeskNumber}
          station={activeDeskStation}
          onClose={() => setActiveDeskSeatId(null)}
          onSwitchToVSCode={() => openDeskStation(activeDeskSeatId, true)}
          onOpenArcadeVault={() =>
            openArcadeMachine("turbo_racer", undefined, true)
          }
          onOpenPvpDuel={openPvpLobby}
          onLiveScore={handleReportLiveScore}
          onShareAchievement={(msg) => {
            sendSpeech(msg, true);
            triggerEmote("done");
            showToast("🎉 Đã khoe thành tích máy trạm với cả lớp!");
          }}
        />
      )}

      {arcadeModal && (
        <ArcadeMachineDialog
          key={`${arcadeModal.machineId}-${Boolean(arcadeModal.hallOfFame)}`}
          open={Boolean(arcadeModal)}
          initialMachineId={arcadeModal.machineId}
          initialShowHallOfFame={arcadeModal.hallOfFame}
          sessionLeaderboard={sessionLeaderboard}
          onClose={() => setArcadeModal(null)}
          onOpenPvpDuel={openPvpLobby}
          onLiveScore={handleReportLiveScore}
          onLaunchDeskStation={(stationId) => {
            setArcadeModal(null);
            if (stationId === "vscode") {
              setVscodeOpen(true);
            } else {
              const target = DESK_STATIONS.find((s) => s.id === stationId);
              if (target) {
                setActiveDeskSeatId(`seat-desk-${target.defaultDeskNumber}`);
              }
            }
          }}
          onShareAchievement={(msg) => {
            sendSpeech(msg, true);
            triggerEmote("fireworks");
            showToast("🏆 Đã khoe kỷ lục Phòng Game với cả lớp!");
          }}
        />
      )}

      <PvpDuelDialog
        open={pvpOpen}
        selfUserId={roomData.currentUser.userId}
        selfFullName={roomData.currentUser.fullName}
        onlinePlayers={onlinePlayers}
        match={pvpMatch}
        onClose={() => setPvpOpen(false)}
        onSendInvite={(guest: PlayerState, gameKind: PvpGameKind) => {
          const matchId = `pvp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
          const seed = Date.now();
          setPvpMatch(
            createInitialPvpMatch({
              matchId,
              gameKind,
              seed,
              hostId: roomData.currentUser.userId,
              hostName: roomData.currentUser.fullName,
              guestId: guest.userId,
              guestName: guest.fullName,
              status: "pending_host",
            })
          );
          transportRef.current?.sendPvpPacket({
            action: "invite",
            matchId,
            gameKind,
            seed,
            hostId: roomData.currentUser.userId,
            hostName: roomData.currentUser.fullName,
            guestId: guest.userId,
            guestName: guest.fullName,
          });
        }}
        onEmitPvp={(pkt) => transportRef.current?.sendPvpPacket(pkt)}
        onApplyLocalPvp={(updater) =>
          setPvpMatch((prev) => (prev ? updater(prev) : null))
        }
        onLeaveMatch={() => {
          if (pvpMatch) {
            transportRef.current?.sendPvpPacket({
              action: "leave",
              matchId: pvpMatch.matchId,
              fromId: roomData.currentUser.userId,
              fromName: roomData.currentUser.fullName,
            });
          }
          setPvpMatch(null);
        }}
        onVictoryCelebrate={(oppName, modeName, bonusScore) => {
          if (bonusScore > 0) {
            handleReportLiveScore("pvp:duel", "Song Đấu 1v1", "⚔️", bonusScore);
          }
          triggerEmote("fireworks");
          const msg = `⚔️ Chiến thắng trận Song Đấu 1v1 (${modeName}) cùng ${oppName}! 🏆`;
          sendSpeech(msg, true);
          showToast(msg, 3600);
        }}
      />

      {activeSeatActivityId && activeSeatActivity && (
        <SeatActivityDialog
          key={activeSeatActivityId}
          open={Boolean(activeSeatActivityId)}
          classId={roomData.classId}
          classCode={roomData.classCode}
          seatLabel={activeSeatActivityLabel}
          activity={activeSeatActivity}
          recentSessions={roomData.recentSessions}
          onClose={() => setActiveSeatActivityId(null)}
          onTriggerEmote={(em) => triggerEmote(em)}
          onShareMessage={(msg, em) => {
            sendSpeech(msg, true);
            if (em) triggerEmote(em);
            showToast(msg, 3400);
          }}
        />
      )}

      <HelpGuideDialog open={helpOpen} onClose={() => setHelpOpen(false)} />

      <Soccer357Dialog
        open={soccer357Open}
        soccerBall={soccerBallRef.current}
        onClose={() => setSoccer357Open(false)}
        onResetPitchBall={() => {
          const next = createInitialSoccerBall(
            getActiveSoccerBounds(effectiveZone)
          );
          soccerBallRef.current = next;
          transportRef.current?.sendBallState(next);
          showToast("⚽ Đã đặt lại tỉ số 0-0 và đưa bóng về tâm sân cỏ!");
        }}
        onAnnounceFormat={(formatLabel) => {
          const msg = `⚽ Kèo bóng mới trên sân cỏ: ${formatLabel} — vào sân chiến thôi cả lớp ơi!`;
          sendSpeech(msg, true);
          triggerEmote("fireworks");
          showToast(msg, 3600);
        }}
        onLiveScore={handleReportLiveScore}
        onShareAchievement={(msg) => {
          sendSpeech(msg, true);
          triggerEmote("fireworks");
          showToast("⚽ Đã khoe thành tích Đá Banh 3-5-7 với cả lớp!", 3400);
        }}
      />

      <WhiteboardDialog
        open={whiteboardOpen}
        classCode={roomData.classCode}
        currentUserId={roomData.currentUser.userId}
        isTeacher={isTeacher}
        strokes={whiteboardStrokes}
        onAddStroke={(stroke) => {
          setWhiteboardStrokes((prev) => [...prev.slice(-120), stroke]);
          transportRef.current?.sendWhiteboard({ action: "stroke", stroke });
        }}
        onClear={() => {
          setWhiteboardStrokes([]);
          transportRef.current?.sendWhiteboard({ action: "clear" });
        }}
        onClose={() => setWhiteboardOpen(false)}
      />

      <CityNpcQuizDialog
        npc={
          activeNpcId
            ? CITY_NPC_PEDESTRIANS.find((n) => n.id === activeNpcId) ?? null
            : null
        }
        solvedQuizIds={passport.solvedQuizIds}
        onClose={() => setActiveNpcId(null)}
        onSolvedQuiz={handleSolvedNpcQuiz}
      />

      <CityPassportDialog
        open={passportOpen}
        passport={passport}
        isDriving={isDriving}
        onClose={() => setPassportOpen(false)}
        onSelectVehicle={(vehId: CityVehicleId, startNow: boolean) => {
          setPassport((prev) => ({ ...prev, selectedVehicle: vehId }));
          if (startNow && effectiveZone === "city" && !selfSeatedAt) {
            setIsDriving(true);
            classroomAudio.play("turbo");
            const veh = CITY_VEHICLE_BY_ID[vehId];
            showToast(
              `${veh.emoji} Đang lái ${veh.name} — WASD / Click để dạo phố!`,
              2400
            );
          }
        }}
        onUnlockVehicle={(vehId: CityVehicleId) => {
          const veh = CITY_VEHICLE_BY_ID[vehId];
          if (!veh) return;
          setPassport((prev) => {
            if (prev.unlockedVehicles.includes(vehId)) return prev;
            if (prev.coins < veh.costCoins) return prev;
            classroomAudio.play("fireworks");
            triggerEmote("fireworks");
            showToast(
              `🎉 Đã mở khóa ${veh.emoji} ${veh.name}! Bấm [V] để lái ngay!`,
              3600
            );
            return {
              ...prev,
              coins: prev.coins - veh.costCoins,
              selectedVehicle: vehId,
              unlockedVehicles: [...prev.unlockedVehicles, vehId],
            };
          });
        }}
      />
    </div>
  );
}
