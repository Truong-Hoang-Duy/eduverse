"use client";

import {
  ArrowLeft,
  Anchor,
  Camera,
  Car,
  Code2,
  Compass,
  Eye,
  Hand,
  HelpCircle,
  Lightbulb,
  Lock,
  Maximize2,
  MessageCircle,
  Monitor,
  Music,
  Palette,
  PenTool,
  RotateCcw,
  RotateCw,
  Send,
  Settings2,
  SlidersHorizontal,
  Smile,
  Sun,
  Swords,
  Target,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  generateClassroomBugHuntAction,
  generateClassroomQuizAction,
  setClassRoom3DEnabledAction,
} from "@/lib/actions/classroom3d";
import { listRoom3DFeedbacksAction } from "@/lib/actions/room3d-feedback";
import {
  ARCADE_MACHINE_BY_ID,
  getArcadeMachineBySeatId,
  type ArcadeMachineId,
} from "@/lib/classroom3d/arcade-machines";
import { classroomAudio } from "@/lib/classroom3d/audio";
import { defaultAvatarForUser, sanitizeAvatarConfig } from "@/lib/classroom3d/avatar";
import {
  CITY_ELEVATOR_BY_ID,
  CITY_INDOOR_STORE_BY_ID,
  type BuildingElevatorDef,
  type BuildingFloorOption,
  type CityIndoorStoreDef,
  type MallShopOfferItem,
} from "@/lib/classroom3d/city-buildings";
import {
  CITY_FLEET_BY_ID,
  findNearestHarborDock,
  findNearestLandingShore,
  isPositionAtSea,
  type CityFleetCraftId,
  type HarborDockDef,
} from "@/lib/classroom3d/city-fleet";
import {
  GRABBABLE_PROP_META,
  computeThrowVelocityToPoint,
  createInitialCityGrabbables,
  getPropSupportHeightAt,
  type GrabbablePropEntity,
  type GrabbablePropKind,
} from "@/lib/classroom3d/city-grabbables";
import {
  CITY_BUS_STOPS,
  CITY_DOOR_BY_ID,
  CITY_KNOWLEDGE_CRYSTALS,
  CITY_NPC_PEDESTRIANS,
  CITY_VEHICLE_BY_ID,
  createInitialCityPassport,
  createInitialCityShuttles,
  recordCityQuestStep,
  type CityDoorId,
  type CityNpcPedestrian,
  type CityPassportState,
  type CityQuestId,
  type CityShuttleState,
  type CityVehicleId,
  type NpcQuizQuestion,
} from "@/lib/classroom3d/city-life";
import {
  CITY_FOOD_STALL_BY_ID,
  ROAMING_STREET_VENDORS,
  detectCurrentNamedStreetOrArea,
  type CityFoodStallDef,
  type RoamingStreetVendorDef,
  type StreetFoodDishDef,
} from "@/lib/classroom3d/city-street-food";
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
  CITY_POOL_WATER_BOUNDS,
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
  GRAND_PRIX_TRACKS,
  advanceGrandPrixCheckpoint,
  createGrandPrixLobby,
  formatRaceTimeMs,
  getCraftPassengerCapacity,
  type GrandPrixRaceState,
  type GrandPrixTrackId,
} from "@/lib/classroom3d/city-multiplayer-plus";
import {
  JAM_INSTRUMENT_BY_ID,
  evaluateBreakTimerStatus,
  playQuantizedJamNote,
  type JamInstrumentId,
} from "@/lib/classroom3d/jam-flycam-director";
import {
  applyExpoOscarVote,
  applyGlassBridgeEvent,
  applyServerRackPatch,
  createGlassBridgeState,
  createServerRescueState,
  parseCodedDroneFlightPlan,
  type CityBugHuntState,
  type CityBugMonster,
  type CodedDroneShow,
  type ExpoOscarCategory,
  type ExpoOscarVoteMap,
} from "@/lib/classroom3d/pedagogy-upgrades";
import {
  SECRET_OFFSHORE_ISLANDS,
  WEATHER_OPTIONS,
  computePetEvolutionTier,
  PET_EVOLUTION_META,
  type CodingSeaCreature,
  type SecretOffshoreIslandDef,
} from "@/lib/classroom3d/world-life-upgrades";
import {
  UNDERWATER_MEGAFAUNA,
  UNDERWATER_RELICS,
  VIETNAM_ARCHIPELAGO_BY_ID,
  VIETNAM_SEA_ARCHIPELAGOS,
  computeSafeDeepDiveEntry,
  evaluateOceanSurfaceAndShore,
  findNearestUnderwaterBiome,
  isPlayerInOceanWater,
  type UnderwaterMegafaunaDef,
  type UnderwaterRelicDef,
  type VietnamArchipelagoDef,
  type VietnamArchipelagoId,
} from "@/lib/classroom3d/ocean-diving";
import {
  type AnglerInventoryState,
  FISHING_BAIT_BY_ID,
  FISHING_BAITS,
  FISHING_ROD_BY_ID,
  FISHING_RODS_20,
  type FishingBaitId,
  FISH_MUTATION_BY_ID,
  HARBOR_TACKLE_SHOP_POS,
  REAL_FISH_BY_ID,
  REAL_WORLD_FISH_SPECIES,
  computeEffectiveRodStats,
  computeFishSaleTotal,
  computeRodRepairCost,
  computeRodUpgradeCost,
  createInitialAnglerInventory,
  detectFishingWaterContext,
  isNearHarborTackleShop,
  rollRealFishCatch,
  sanitizeAnglerInventory,
} from "@/lib/classroom3d/ocean-angler";
import {
  type FlagActionPacket,
  type MovePacket,
  type PresencePayload,
  SupabaseClassroomTransport,
  type WorldUpgradePacket,
} from "@/lib/classroom3d/transport";
import type {
  AvatarConfig,
  CityDistrictId,
  CityVenueHubId,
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
  WeatherKind,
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
import { CityExpandedMapDialog } from "./hud/city-expanded-map-dialog";
import { CityFishingDialog } from "./hud/city-fishing-dialog";
import {
  AnglerBackpackAndShopDialog,
  type AnglerDialogTab,
  AnglerDockButtons,
  LiveFishingHudOverlay,
  type LiveFishingSessionState,
} from "./hud/ocean-angler-hud";
import { CityFleetDialog } from "./hud/city-fleet-dialog";
import {
  CityNpcQuizDialog,
  CityPassportDialog,
} from "./hud/city-game-dialogs";
import {
  BreakTimerBanner,
  FlycamTourHudAndModal,
  JamBandFloatingDock,
} from "./hud/city-jam-flycam-hud";
import {
  BugCatchQuizDialog,
  BugDexCollectionDialog,
  OscarCeremonyDialog,
  ServerRackPatchDialog,
} from "./hud/city-pedagogy-dialogs";
import { CityVenueHubDialog } from "./hud/city-venue-hub-dialog";
import { DeskStationDialog } from "./hud/desk-station-dialog";
import { ExpoProjectDialog } from "./hud/expo-project-dialog";
import { GameFeedbackDialog } from "./hud/game-feedback-dialog";
import { HelpGuideDialog } from "./hud/help-guide-dialog";
import { MiniGameOverlay } from "./hud/minigame-overlay";
import {
  OceanDivingFloatingBar,
  OceanExplorerJournalDialog,
} from "./hud/ocean-diving-hud";
import {
  BuildingElevatorDialog,
  IndoorMallStoreDialog,
} from "./hud/city-building-dialog";
import { StreetFoodMenuDialog } from "./hud/city-street-food-dialog";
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
    label: "Thành phố Học viện CodeLuma (12 Điểm đến)",
    short: "Thành phố",
    desc: "12 Khu phố liên hoàn · Học viện · Game · Sân bóng đá · Bóng rổ · Cầu lông/Pickleball · Carnival · Go-Kart · Đài thiên văn",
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
    label: "Sân Bóng Đá",
    short: "Sân bóng",
    desc: "Sân cỏ lớn · Sút xa [F] · Đá giao hữu & Luân lưu 11m",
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
  // Góc nhìn Isometric khóa chuẩn kiểu Play Together + Đồ họa Cao HD Cinema mặc định (có lưu tùy chọn máy)!
  const [cameraAngleIdx, setCameraAngleIdx] = useState(0);
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = window.localStorage.getItem("codeluma_gfx_quality_v2");
        if (
          saved === "low" ||
          saved === "balanced" ||
          saved === "high" ||
          saved === "ultra"
        ) {
          return saved;
        }
      } catch {
        // ignore
      }
    }
    return "high";
  });

  useEffect(() => {
    try {
      window.localStorage.setItem("codeluma_gfx_quality_v2", graphicsQuality);
    } catch {
      // ignore
    }
  }, [graphicsQuality]);
  const [tvMode, setTvMode] = useState(false);
  const [muted, setMuted] = useState(false);
  const [lofiOn, setLofiOn] = useState(false);

  // Popover tối giản (<10% màn hình — chỉ mở khi người dùng bấm!)
  const [showRoster, setShowRoster] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [showEmoteMenu, setShowEmoteMenu] = useState(false);
  const [showChatMenu, setShowChatMenu] = useState(false);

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
  const [fleetOpen, setFleetOpen] = useState(false);
  const [activeCraftId, setActiveCraftId] =
    useState<CityFleetCraftId>("convertible");
  const [activeVenueHub, setActiveVenueHub] = useState<CityVenueHubId | null>(
    null
  );
  const [pvpMatch, setPvpMatch] = useState<ActivePvpMatch | null>(null);
  const [incomingPvpInvite, setIncomingPvpInvite] = useState<
    Extract<PvpPacket, { action: "invite" }> | null
  >(null);
  const [sessionLeaderboard, setSessionLeaderboard] =
    useState<SessionLeaderboardMap>({});
  const sessionLeaderboardRef = useRef<SessionLeaderboardMap>({});
  const [helpOpen, setHelpOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [newFeedbackCount, setNewFeedbackCount] = useState(0);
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
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string | null>(null);
  const [openDoors, setOpenDoors] = useState<
    Partial<Record<CityDoorId, boolean>>
  >({});
  const [passportOpen, setPassportOpen] = useState(false);
  const [expandedMapOpen, setExpandedMapOpen] = useState(false);
  const [roomEnabledForStudents, setRoomEnabledForStudents] = useState<boolean>(
    roomData.room3DEnabledForStudents !== false
  );
  const [activeNpcId, setActiveNpcId] = useState<string | null>(null);
  const [liveShuttles, setLiveShuttles] = useState<CityShuttleState[]>(() =>
    createInitialCityShuttles()
  );
  const [liveNpcs, setLiveNpcs] = useState<{ id: string; x: number; z: number }[]>(
    []
  );
  const grabbablesRef = useRef<GrabbablePropEntity[]>(
    createInitialCityGrabbables()
  );
  const [grabbableProps, setGrabbableProps] = useState<GrabbablePropEntity[]>(
    () => grabbablesRef.current
  );
  const [heldPropId, setHeldPropId] = useState<string | null>(null);
  const [throwAimMode, setThrowAimMode] = useState(false);

  // --- 12 Nâng cấp Thế giới Mở & Sư phạm (Nhóm 1 -> Nhóm 4) ---
  const petEvolutionTier = useMemo(
    () => computePetEvolutionTier(roomData.currentUser.progress),
    [roomData.currentUser.progress]
  );
  const [passengerOfUserId, setPassengerOfUserId] = useState<string | null>(
    null
  );
  const [passengerSeatIndex, setPassengerSeatIndex] = useState(0);
  const propThrowersRef = useRef<
    Record<
      string,
      { userId: string; fullName: string; originX: number; originZ: number }
    >
  >({});
  const catchComboRef = useRef(0);

  const [grandPrixRace, setGrandPrixRace] =
    useState<GrandPrixRaceState | null>(null);
  const grandPrixRaceRef = useRef<GrandPrixRaceState | null>(null);
  useEffect(() => {
    grandPrixRaceRef.current = grandPrixRace;
  }, [grandPrixRace]);

  const [droneShows, setDroneShows] = useState<CodedDroneShow[]>([]);
  const [oscarVotes, setOscarVotes] = useState<ExpoOscarVoteMap>({});
  const oscarVotesRef = useRef<ExpoOscarVoteMap>({});
  useEffect(() => {
    oscarVotesRef.current = oscarVotes;
  }, [oscarVotes]);
  const [oscarCeremonyOpen, setOscarCeremonyOpen] = useState(false);

  const [bugHunt, setBugHunt] = useState<CityBugHuntState | null>(null);
  const bugHuntRef = useRef<CityBugHuntState | null>(null);
  useEffect(() => {
    bugHuntRef.current = bugHunt;
  }, [bugHunt]);
  const [activeCatchingBug, setActiveCatchingBug] =
    useState<CityBugMonster | null>(null);
  const [bugDexOpen, setBugDexOpen] = useState(false);
  const [isSpawningBugs, setIsSpawningBugs] = useState(false);
  const [unlockedBugSpecies, setUnlockedBugSpecies] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(
          `codeluma_bugdex_${roomData.classId}`
        );
        if (raw) return JSON.parse(raw) as string[];
      } catch {
        // ignore
      }
    }
    return [];
  });

  const [activePatchingRackId, setActivePatchingRackId] = useState<
    string | null
  >(null);
  const [hasStarlightWish, setHasStarlightWish] = useState(false);

  const [fishingOpen, setFishingOpen] = useState(false);
  const [fishingSpotLabel] = useState("Bến Cảng Sunset Marina");
  const [angler, setAngler] = useState<AnglerInventoryState>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(
          `codeluma_angler_${roomData.currentUser.userId}_${roomData.classId}`
        );
        if (raw) return sanitizeAnglerInventory(JSON.parse(raw));
      } catch {
        // ignore
      }
    }
    return createInitialAnglerInventory();
  });
  const [anglerBackpackOpen, setAnglerBackpackOpen] = useState(false);
  const [anglerBackpackTab, setAnglerBackpackTab] =
    useState<AnglerDialogTab>("my_rods");
  const [liveFishingSession, setLiveFishingSession] =
    useState<LiveFishingSessionState | null>(null);
  const fishingBiteTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        `codeluma_angler_${roomData.currentUser.userId}_${roomData.classId}`,
        JSON.stringify(angler)
      );
    } catch {
      // ignore storage quota errors
    }
  }, [angler, roomData.classId, roomData.currentUser.userId]);

  useEffect(() => {
    return () => {
      if (fishingBiteTimerRef.current !== null) {
        window.clearTimeout(fishingBiteTimerRef.current);
      }
    };
  }, []);
  const [caughtFishIds, setCaughtFishIds] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(
          `codeluma_fishing_${roomData.classId}`
        );
        if (raw) return JSON.parse(raw) as string[];
      } catch {
        // ignore
      }
    }
    return [];
  });
  const [claimedIslandIds, setClaimedIslandIds] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(
          `codeluma_islands_${roomData.classId}`
        );
        if (raw) return JSON.parse(raw) as string[];
      } catch {
        // ignore
      }
    }
    return [];
  });

  // --- Khám phá Đại dương & Lặn biển Scuba 3D + Tàu Ngầm Kính Cầu Nautilus ---
  const [isDiving, setIsDiving] = useState(false);
  const [seaScooterOn, setSeaScooterOn] = useState(false);
  const [oceanJournalOpen, setOceanJournalOpen] = useState(false);
  const [streetFoodModal, setStreetFoodModal] = useState<{
    stall: CityFoodStallDef | null;
    vendor: RoamingStreetVendorDef | null;
  } | null>(null);
  const [diveTelemetry, setDiveTelemetry] = useState({
    atSeaWater: false,
    depthMeters: 0,
    oxygenPct: 100,
    x: 0,
    z: 92,
  });
  const lastDiveHudSyncRef = useRef(0);
  const [collectedRelicIds, setCollectedRelicIds] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(
          `codeluma_ocean_relics_${roomData.classId}`
        );
        if (raw) return JSON.parse(raw) as string[];
      } catch {
        // ignore
      }
    }
    return [];
  });
  const [scannedMegafaunaIds, setScannedMegafaunaIds] = useState<string[]>(
    () => {
      if (typeof window !== "undefined") {
        try {
          const raw = window.localStorage.getItem(
            `codeluma_ocean_fauna_${roomData.classId}`
          );
          if (raw) return JSON.parse(raw) as string[];
        } catch {
          // ignore
        }
      }
      return [];
    }
  );
  const [visitedArchipelagoIds, setVisitedArchipelagoIds] = useState<string[]>(
    () => {
      if (typeof window !== "undefined") {
        try {
          const raw = window.localStorage.getItem(
            `codeluma_vn_archipelagos_${roomData.classId}`
          );
          if (raw) return JSON.parse(raw) as string[];
        } catch {
          // ignore
        }
      }
      return [];
    }
  );

  const [activeJamInstrument, setActiveJamInstrument] =
    useState<JamInstrumentId | null>(null);
  const [jamPulses, setJamPulses] = useState<
    Partial<Record<JamInstrumentId, number>>
  >({});

  const [flycamRecordingCaption, setFlycamRecordingCaption] = useState<
    string | null
  >(null);
  const [flycamProgressPct, setFlycamProgressPct] = useState(0);
  const [flycamVideoUrl, setFlycamVideoUrl] = useState<string | null>(null);
  const breakWarned30sRef = useRef(false);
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
    setIsDiving(false);
    setSeaScooterOn(false);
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
            transport.sendWorldUpgrade({
              type: "expo_vote_request",
              data: { requesterId: roomData.currentUser.userId },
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
              isDriving: Boolean(pkt.isDriving),
              isDiving: Boolean(pkt.isDiving),
              vehicleId: pkt.vehicleId,
              heldPropKind: pkt.heldPropKind ?? null,
              fishingRodTier: pkt.fishingRodTier ?? null,
              passengerOfUserId: pkt.passengerOfUserId ?? null,
              passengerSeatIndex: pkt.passengerSeatIndex,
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
        onRoomAccess: (enabled) => {
          setRoomEnabledForStudents(enabled);
          if (!enabled && !isTeacher) {
            classroomAudio.setLofi(false);
            showToast(
              "🔒 Thầy giáo vừa tắt Phòng 3D để cả lớp tập trung học bài!",
              4200
            );
          } else if (enabled && !isTeacher) {
            classroomAudio.play("bell");
            showToast("🎉 Thầy giáo đã mở lại Phòng 3D cho cả lớp!", 3200);
          }
        },
        onWorldUpgrade: (pkt: WorldUpgradePacket) => {
          switch (pkt.type) {
            case "prop_throw": {
              const d = pkt.data;
              propThrowersRef.current[d.propId] = {
                userId: d.throwerId,
                fullName: d.throwerName,
                originX: d.x,
                originZ: d.z,
              };
              const nextProps = [...grabbablesRef.current];
              const idx = nextProps.findIndex((p) => p.id === d.propId);
              const thrownEntity: GrabbablePropEntity = {
                id: d.propId,
                kind: d.kind,
                x: d.x,
                y: d.y,
                z: d.z,
                vx: d.vx,
                vy: d.vy,
                vz: d.vz,
                yaw: 0,
                spinVel: 6.5,
                heldByUserId: null,
              };
              if (idx >= 0) nextProps[idx] = thrownEntity;
              else nextProps.push(thrownEntity);
              grabbablesRef.current = nextProps;
              setGrabbableProps(nextProps);
              break;
            }
            case "prop_catch": {
              const d = pkt.data;
              delete propThrowersRef.current[d.propId];
              const nextProps = grabbablesRef.current.map((p) =>
                p.id === d.propId
                  ? { ...p, heldByUserId: d.catcherId, vx: 0, vy: 0, vz: 0 }
                  : p
              );
              grabbablesRef.current = nextProps;
              setGrabbableProps(nextProps);
              classroomAudio.play("gem_pickup");
              showToast(
                `🧤 ${d.catcherName} bắt dính đường chuyền của ${d.throwerName} (Combo x${d.comboCount})!`,
                2600
              );
              break;
            }
            case "hoop_score": {
              classroomAudio.play("goal");
              showToast(
                `🏀 SWISH! ${pkt.data.scorerName} ném rổ 3D chuẩn xác từ ${pkt.data.distanceMeters.toFixed(1)}m (+${pkt.data.points}đ)!`,
                3400
              );
              break;
            }
            case "grand_prix": {
              const gp = pkt.data;
              if (gp.kind === "sync_state") {
                setGrandPrixRace(gp.state);
                if (gp.state?.status === "lobby") {
                  const tr = GRAND_PRIX_TRACKS[gp.state.trackId];
                  classroomAudio.play("bell");
                  showToast(
                    `${tr.emoji} ${gp.state.hostName} vừa mở ${tr.name} — Lái tới cổng bấm [E] tham gia ngay!`,
                    4500
                  );
                }
              } else if (gp.kind === "join_race") {
                setGrandPrixRace((prev) => {
                  if (!prev || prev.raceId !== gp.raceId) return prev;
                  return {
                    ...prev,
                    racers: {
                      ...prev.racers,
                      [gp.userId]: {
                        userId: gp.userId,
                        fullName: gp.fullName,
                        lap: 1,
                        nextCheckpointIndex: 0,
                        finishedAtMs: null,
                        elapsedMs: null,
                      },
                    },
                  };
                });
              } else if (gp.kind === "checkpoint_hit") {
                setGrandPrixRace((prev) => {
                  if (!prev || prev.raceId !== gp.raceId) return prev;
                  const nextRacers = {
                    ...prev.racers,
                    [gp.userId]: {
                      userId: gp.userId,
                      fullName: gp.fullName,
                      lap: gp.lap,
                      nextCheckpointIndex: gp.nextCheckpointIndex,
                      finishedAtMs: gp.finishedAtMs,
                      elapsedMs: gp.elapsedMs,
                    },
                  };
                  if (gp.elapsedMs !== null) {
                    classroomAudio.play("fireworks");
                    showToast(
                      `🏁 ${gp.fullName} cán đích Grand Prix trong ${formatRaceTimeMs(gp.elapsedMs)}!`,
                      4000
                    );
                  }
                  const allDone = Object.values(nextRacers).every(
                    (r) => r.finishedAtMs !== null
                  );
                  return {
                    ...prev,
                    status: allDone ? "finished" : prev.status,
                    racers: nextRacers,
                  };
                });
              }
              break;
            }
            case "drone_show": {
              const d = pkt.data;
              setDroneShows((prev) => [
                ...prev.filter((s) => s.ownerId !== d.ownerId).slice(-7),
                { ...d, petDance: false },
              ]);
              classroomAudio.play("spark_hit");
              showToast(
                `🚁 ${d.ownerName} vừa chạy code Python phóng Drone 3D vẽ ánh sáng trên bầu trời!`,
                3500
              );
              break;
            }
            case "expo_vote": {
              setOscarVotes((prev) =>
                applyExpoOscarVote(
                  prev,
                  pkt.data.voterId,
                  pkt.data.projectId,
                  pkt.data.category
                )
              );
              break;
            }
            case "expo_vote_request": {
              if (Object.keys(oscarVotesRef.current).length > 0) {
                transport.sendWorldUpgrade({
                  type: "expo_vote_bulk",
                  data: oscarVotesRef.current,
                });
              }
              if (isTeacher && bugHuntRef.current) {
                transport.sendWorldUpgrade({
                  type: "bug_hunt_sync",
                  data: bugHuntRef.current,
                });
              }
              break;
            }
            case "expo_vote_bulk": {
              setOscarVotes((prev) => ({ ...pkt.data, ...prev }));
              break;
            }
            case "bug_hunt_sync": {
              setBugHunt(pkt.data);
              if (pkt.data) {
                classroomAudio.play("bell");
                showToast(
                  `🐛 SỰ KIỆN SĂN BUG! Thầy vừa thả 10 Quái Vật Bug "${pkt.data.sessionTitle}" khắp 12 khu phố!`,
                  4800
                );
              }
              break;
            }
            case "bug_caught": {
              setBugHunt((prev) => {
                if (!prev) return null;
                return {
                  ...prev,
                  bugs: prev.bugs.map((b) =>
                    b.id === pkt.data.bugId
                      ? { ...b, caughtByName: pkt.data.catcherName }
                      : b
                  ),
                };
              });
              showToast(
                `🎯 ${pkt.data.catcherName} vừa thu phục 1 Quái Vật Bug ngoài phố!`,
                2400
              );
              break;
            }
            case "jam_note": {
              playQuantizedJamNote(
                pkt.data.instrument,
                pkt.data.noteIndex,
                classroomAudio.isMuted()
              );
              setJamPulses((prev) => ({
                ...prev,
                [pkt.data.instrument]: Date.now(),
              }));
              break;
            }
            case "glass_step": {
              setRoomState((prev) => {
                if (prev.activeGame?.kind !== "glass_bridge") return prev;
                if (pkt.data.reachedGoal) {
                  classroomAudio.play("fireworks");
                  showToast(
                    `🏆 ${pkt.data.fullName} đã chinh phục Cầu Kính Thuật Toán!`,
                    3200
                  );
                }
                return {
                  ...prev,
                  activeGame: applyGlassBridgeEvent(prev.activeGame, pkt.data),
                };
              });
              break;
            }
            case "server_patch": {
              setRoomState((prev) => {
                if (prev.activeGame?.kind !== "server_rescue") return prev;
                const next = applyServerRackPatch(
                  prev.activeGame,
                  pkt.data.rackId,
                  pkt.data.userId,
                  pkt.data.fullName,
                  Boolean(pkt.data.coolOnly)
                );
                if (!pkt.data.coolOnly) {
                  classroomAudio.play(
                    next.status === "victory" ? "fireworks" : "gem_pickup"
                  );
                  showToast(
                    next.status === "victory"
                      ? "🏆 CHIẾN THẮNG! Cả lớp đã cứu Trạm Server thành công!"
                      : `🛠️ ${pkt.data.fullName} vừa vá xong 1 Tủ Server (${next.patchedCount}/${next.targetPatches})!`,
                    2800
                  );
                }
                return {
                  ...prev,
                  fireworksAt:
                    next.status === "victory" ? Date.now() : prev.fireworksAt,
                  activeGame: next,
                };
              });
              break;
            }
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
        setIsDiving(false);
        setActiveDistrict("academy");
        commandApiRef.current?.teleportSelf(
          seat.x,
          seat.z,
          seat.yaw,
          seat.id,
          targetAcademicZone
        );
        showToast("💻 Chế độ Tập trung code!");
      }
    } else if (roomState.mode === "demo_day" && !isTeacher) {
      setIsDriving(false);
      setIsDiving(false);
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
        showToast("🎤 Đến lượt em thuyết trình!");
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
      setIsDiving(false);
      setSeaScooterOn(false);
      setPassengerOfUserId(null);
      setActiveElevator(null);
      setActiveIndoorStore(null);
      setStreetFoodModal(null);
      setActiveVenueHub(null);
      setFishingOpen(false);
      setOceanJournalOpen(false);
      setExpandedMapOpen(false);
      setOpenDoors((prev) => ({ ...prev, "door-academy": true }));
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
        targetZone,
        0
      );
      showToast("🏫 Thầy triệu hồi cả lớp về Học Viện!");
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

  const heldPropEntity = useMemo(
    () => grabbableProps.find((p) => p.id === heldPropId) ?? null,
    [grabbableProps, heldPropId]
  );
  const heldPropKind: GrabbablePropKind | null = heldPropEntity?.kind ?? null;
  const heldPropMeta = heldPropKind ? GRABBABLE_PROP_META[heldPropKind] : null;

  const updateGrabbables = useCallback(
    (updater: (prev: GrabbablePropEntity[]) => GrabbablePropEntity[]) => {
      const next = updater(grabbablesRef.current);
      grabbablesRef.current = next;
      setGrabbableProps(next);
    },
    []
  );

  /** Đặt nhẹ đồ vật đang cầm xuống trước mặt (tự khớp lên mặt bàn Cafe / Bàn máy tính nếu đứng cạnh bàn!). */
  const handleDropHeldProp = useCallback(() => {
    if (!heldPropId) return;
    const self = selfPlayerRef.current;
    const dropX = self.x + Math.sin(self.yaw) * 0.92;
    const dropZ = self.z + Math.cos(self.yaw) * 0.92;
    classroomAudio.play("step");
    updateGrabbables((prev) =>
      prev.map((p) => {
        if (p.id !== heldPropId) return p;
        const sup = getPropSupportHeightAt(
          dropX,
          dropZ,
          p.kind,
          CITY_POOL_WATER_BOUNDS
        );
        return {
          ...p,
          heldByUserId: null,
          x: dropX,
          y: sup.surfaceY + 0.08,
          z: dropZ,
          vx: 0,
          vy: 0,
          vz: 0,
          yaw: self.yaw,
          spinVel: 0,
        };
      })
    );
    setHeldPropId(null);
    setThrowAimMode(false);
    showToast("📦 Đã đặt đồ vật xuống!", 1800);
  }, [heldPropId, showToast, updateGrabbables]);

  /** Ném đồ vật đang cầm theo quỹ đạo Parabol vật lý tới đúng điểm click chuột (hoặc ném thẳng về phía trước). */
  const handleThrowHeldPropToPoint = useCallback(
    (targetX: number, targetZ: number) => {
      if (!heldPropId) return;
      const self = selfPlayerRef.current;
      const item = grabbablesRef.current.find((p) => p.id === heldPropId);
      if (!item) return;
      const startX = self.x + Math.sin(self.yaw) * 0.55;
      const startY = self.y + 1.05;
      const startZ = self.z + Math.cos(self.yaw) * 0.55;
      const vel = computeThrowVelocityToPoint(
        startX,
        startY,
        startZ,
        targetX,
        targetZ,
        item.kind
      );
      self.yaw = Math.atan2(targetX - self.x, targetZ - self.z);
      classroomAudio.play("spark_throw");
      updateGrabbables((prev) =>
        prev.map((p) =>
          p.id === heldPropId
            ? {
                ...p,
                heldByUserId: null,
                x: startX,
                y: startY,
                z: startZ,
                vx: vel.vx,
                vy: vel.vy,
                vz: vel.vz,
                spinVel: 6.8,
              }
            : p
        )
      );
      const meta = GRABBABLE_PROP_META[item.kind];
      propThrowersRef.current[heldPropId] = {
        userId: self.userId,
        fullName: self.fullName,
        originX: startX,
        originZ: startZ,
      };
      transportRef.current?.sendWorldUpgrade({
        type: "prop_throw",
        data: {
          propId: heldPropId,
          kind: item.kind,
          throwerId: self.userId,
          throwerName: self.fullName,
          x: Number(startX.toFixed(2)),
          y: Number(startY.toFixed(2)),
          z: Number(startZ.toFixed(2)),
          vx: Number(vel.vx.toFixed(2)),
          vy: Number(vel.vy.toFixed(2)),
          vz: Number(vel.vz.toFixed(2)),
          ts: Date.now(),
        },
      });
      setHeldPropId(null);
      setThrowAimMode(false);
      showToast(
        `🎯 Đã ném ${meta.emoji} ${meta.label} — bạn cùng lớp đứng đón sẽ tự bắt dính!`,
        2200
      );
    },
    [heldPropId, showToast, updateGrabbables]
  );

  const handleGrabProp = useCallback(
    (propId: string) => {
      const self = selfPlayerRef.current;
      const target = grabbablesRef.current.find((p) => p.id === propId);
      if (!target || target.heldByUserId) return;

      const dist = Math.hypot(self.x - target.x, self.z - target.z);
      if (dist > 4.6) {
        commandApiRef.current?.walkToPoint(target.x, target.z);
        showToast(
          `🏃 Đang tiến lại gần để cầm ${GRABBABLE_PROP_META[target.kind].emoji} ${
            GRABBABLE_PROP_META[target.kind].label
          }...`,
          2000
        );
        return;
      }

      classroomAudio.play("gem_pickup");
      const meta = GRABBABLE_PROP_META[target.kind];
      updateGrabbables((prev) =>
        prev.map((p) => {
          if (p.id === propId) {
            return { ...p, heldByUserId: self.userId, vx: 0, vy: 0, vz: 0 };
          }
          if (p.id === heldPropId) {
            const sup = getPropSupportHeightAt(
              self.x,
              self.z,
              p.kind,
              CITY_POOL_WATER_BOUNDS
            );
            return {
              ...p,
              heldByUserId: null,
              x: self.x + 0.45,
              y: sup.surfaceY,
              z: self.z + 0.45,
              vx: 0,
              vy: 0,
              vz: 0,
            };
          }
          return p;
        })
      );
      setHeldPropId(propId);
      setThrowAimMode(false);
      showToast(
        `✋ Đang cầm ${meta.emoji} ${meta.label} — [G] Đặt xuống · [R] hoặc Shift+Click Chuột để Ném!`,
        3200
      );
    },
    [heldPropId, showToast, updateGrabbables]
  );

  const handleFinishMouseDragProp = useCallback(
    (propId: string, x: number, y: number, z: number) => {
      classroomAudio.play("step");
      updateGrabbables((prev) =>
        prev.map((p) =>
          p.id === propId
            ? { ...p, x, y, z, vx: 0, vy: -0.6, vz: 0, heldByUserId: null }
            : p
        )
      );
    },
    [updateGrabbables]
  );

  const equipFreshDrinkProp = useCallback(
    (kind: GrabbablePropKind, forceReplace: boolean = false) => {
      if (heldPropId && !forceReplace) return;
      const self = selfPlayerRef.current;
      const newId = `prop-fresh-${kind}-${Date.now().toString(36)}`;
      const fresh: GrabbablePropEntity = {
        id: newId,
        kind,
        x: self.x,
        y: self.y + 0.9,
        z: self.z,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw: self.yaw,
        spinVel: 0,
        heldByUserId: self.userId,
      };
      updateGrabbables((prev) => [
        ...prev.filter((p) => p.id !== heldPropId).slice(-22),
        fresh,
      ]);
      setHeldPropId(newId);
    },
    [heldPropId, updateGrabbables]
  );

  const handleOpenFoodStallMenu = useCallback((stall: CityFoodStallDef) => {
    setStreetFoodModal({ stall, vendor: null });
  }, []);

  const handleOpenRoamingVendorMenu = useCallback(
    (vendor: RoamingStreetVendorDef) => {
      setStreetFoodModal({ stall: null, vendor });
    },
    []
  );

  const handleOrderStreetFoodDish = useCallback(
    (dish: StreetFoodDishDef) => {
      if (dish.priceCoins > 0 && passport.coins < dish.priceCoins) {
        showToast(
          `🪙 Bạn cần thêm ${dish.priceCoins - passport.coins} Xu — hãy chọn món Miễn phí 0 Xu hoặc trả lời NPC nhé!`,
          3000
        );
        return;
      }
      if (dish.priceCoins > 0) {
        setPassport((prev) => ({
          ...prev,
          coins: Math.max(0, prev.coins - dish.priceCoins),
        }));
      }
      setStreetFoodModal(null);
      equipFreshDrinkProp(dish.propKind, true);
      classroomAudio.play("gem_pickup");
      triggerEmote("boba");
      sendSpeech(`😋 Vừa mua ${dish.emoji} ${dish.name} nóng hổi cầm trên tay!`, true);
      showToast(dish.tasteToast, 3600);
    },
    [
      equipFreshDrinkProp,
      passport.coins,
      sendSpeech,
      showToast,
      triggerEmote,
    ]
  );

  const handleConsumeHeldTreat = useCallback(() => {
    if (!heldPropId || !heldPropMeta) return;
    updateGrabbables((prev) => prev.filter((p) => p.id !== heldPropId));
    setHeldPropId(null);
    setThrowAimMode(false);
    classroomAudio.play("quiz_win");
    triggerEmote("heart");
    commandApiRef.current?.activateNitroBoost(8000);
    sendSpeech(
      `😋 Thưởng thức ${heldPropMeta.emoji} ${heldPropMeta.label} ngon tuyệt — nạp đầy năng lượng!`,
      true
    );
    showToast(
      `⚡ Ngon tuyệt cú mèo! ${heldPropMeta.emoji} ${heldPropMeta.label} giúp bạn chạy nhanh hơn trong 8 giây!`,
      3400
    );
  }, [
    heldPropId,
    heldPropMeta,
    sendSpeech,
    showToast,
    triggerEmote,
    updateGrabbables,
  ]);

  const handleVendingDrink = useCallback(() => {
    const drinks = [
      "🧋 Trà sữa Trân châu đường đen",
      "🍵 Matcha Kem sữa",
      "🍊 Nước cam tươi mát lạnh",
      "🍓 Soda Dâu Tây",
    ];
    const pick = drinks[Math.floor(Math.random() * drinks.length)];
    classroomAudio.play("gem_pickup");
    equipFreshDrinkProp("boba_cup");
    showToast(`🧃 Đã nhận ${pick}!`);
  }, [equipFreshDrinkProp, showToast]);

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
    equipFreshDrinkProp("coffee_cup");
    showToast(pick, 3800);
  }, [equipFreshDrinkProp, showToast]);

  const handlePopcornStand = useCallback(() => {
    classroomAudio.play("gem_pickup");
    triggerEmote("clap");
    showToast("🍿 Đã lấy hộp Bắp rang bơ nóng hổi — sẵn sàng cổ vũ Demo Day!", 3800);
  }, [showToast, triggerEmote]);

  const handleKoiPond = useCallback(() => {
    classroomAudio.play("quiz_tick");
    triggerEmote("heart");
    showToast("🐟 Đã cho cá Koi ăn!", 2400);
  }, [showToast, triggerEmote]);

  const handleGrandPrixGateInteract = useCallback(
    (trackId: GrandPrixTrackId) => {
      const cur = grandPrixRaceRef.current;
      const track = GRAND_PRIX_TRACKS[trackId];
      const myId = roomData.currentUser.userId;
      const myName = roomData.currentUser.fullName;

      if (cur && cur.status === "lobby" && cur.trackId === trackId) {
        if (cur.racers[myId]) {
          showToast(
            "🏎️ Bạn đã có tên trong danh sách xuất phát — chờ đèn xanh nhé!"
          );
          return;
        }
        setGrandPrixRace((prev) =>
          prev
            ? {
                ...prev,
                racers: {
                  ...prev.racers,
                  [myId]: {
                    userId: myId,
                    fullName: myName,
                    lap: 1,
                    nextCheckpointIndex: 0,
                    finishedAtMs: null,
                    elapsedMs: null,
                  },
                },
              }
            : null
        );
        transportRef.current?.sendWorldUpgrade({
          type: "grand_prix",
          data: {
            kind: "join_race",
            raceId: cur.raceId,
            userId: myId,
            fullName: myName,
          },
        });
        classroomAudio.play("gem_pickup");
        showToast(
          `✅ Đã tham gia ${track.name}! Sẵn sàng xuất phát sau vài giây!`
        );
        return;
      }

      const lobby = createGrandPrixLobby(trackId, myId, myName, Date.now());
      setGrandPrixRace(lobby);
      transportRef.current?.sendWorldUpgrade({
        type: "grand_prix",
        data: { kind: "sync_state", state: lobby },
      });
      classroomAudio.play("bell");
      showToast(
        `${track.emoji} Đã mở phòng chờ ${track.name} (10 giây cho bạn bè cùng lớp bấm [E] tham gia)!`,
        4500
      );
    },
    [roomData.currentUser.fullName, roomData.currentUser.userId, showToast]
  );

  const handleClaimSecretIsland = useCallback(
    (island: SecretOffshoreIslandDef) => {
      if (claimedIslandIds.includes(island.id)) {
        showToast(
          `${island.emoji} ${island.secretTitle}: "${island.secretWisdom}"`,
          4600
        );
        return;
      }
      const next = [...claimedIslandIds, island.id];
      setClaimedIslandIds(next);
      try {
        window.localStorage.setItem(
          `codeluma_islands_${roomData.classId}`,
          JSON.stringify(next)
        );
      } catch {
        // ignore
      }
      setPassport((p) => ({
        ...p,
        coins: p.coins + island.rewardCoins,
        xp: p.xp + island.rewardCoins + 25,
      }));
      classroomAudio.play("fireworks");
      triggerEmote("fireworks");
      const msg = `🏝️ Khám phá thành công ${island.emoji} ${island.name} ngoài Đại dương (+${island.rewardCoins} Xu)!`;
      sendSpeech(msg, true);
      showToast(`${msg} — ${island.secretWisdom}`, 5200);
    },
    [claimedIslandIds, roomData.classId, sendSpeech, showToast, triggerEmote]
  );

  const handleSelectJamInstrument = useCallback(
    (inst: JamInstrumentId) => {
      setActiveJamInstrument(inst);
      const meta = JAM_INSTRUMENT_BY_ID[inst];
      classroomAudio.play("quiz_tick");
      showToast(
        `${meta.emoji} Đã lên bục ${meta.name} — Bấm phím A · S · D · F · G để hòa tấu 120 BPM cùng bạn bè!`,
        3600
      );
    },
    [showToast]
  );

  const handleMeteorWish = useCallback(() => {
    if (hasStarlightWish) return;
    setHasStarlightWish(true);
    setPassport((p) => ({ ...p, coins: p.coins + 30, xp: p.xp + 40 }));
    classroomAudio.play("fireworks");
    triggerEmote("heart");
    sendSpeech("🌠 Đã gửi điều ước dưới Mưa Sao Băng CodeLuma!", true);
    showToast(
      "🌠 Điều ước Sao Băng thành hiện thực! Nhận Hào Quang Sao Vàng + 30 Xu!",
      4500
    );
  }, [hasStarlightWish, sendSpeech, showToast, triggerEmote]);

  const handleCancelFishingCast = useCallback(() => {
    if (fishingBiteTimerRef.current !== null) {
      window.clearTimeout(fishingBiteTimerRef.current);
      fishingBiteTimerRef.current = null;
    }
    setLiveFishingSession(null);
  }, []);

  const handleToggleFishingRodKey1 = useCallback(() => {
    const rod = FISHING_ROD_BY_ID[angler.equippedRodId] ?? FISHING_RODS_20[0];
    const nextInHand = !angler.rodEquippedInHand;
    if (nextInHand && heldPropId) {
      setHeldPropId(null);
      setThrowAimMode(false);
    }
    if (!nextInHand) {
      handleCancelFishingCast();
    }
    setAngler((prev) => ({
      ...prev,
      rodEquippedInHand: nextInHand,
    }));
    classroomAudio.play("gem_pickup");
    showToast(
      nextInHand
        ? `🎣 Đã rút ${rod.emoji} ${rod.name} (Bậc ${rod.tier}) — Ra bờ biển hoặc lên tàu nhấn [E] để câu cá!`
        : "🎒 Đã cất cần câu vào Túi đồ (nhấn phím [1] để mở lại).",
      2800
    );
  }, [
    angler.equippedRodId,
    angler.rodEquippedInHand,
    handleCancelFishingCast,
    heldPropId,
    showToast,
  ]);

  const handleStartFishingCast = useCallback(() => {
    const self = selfPlayerRef.current;
    const rod = FISHING_ROD_BY_ID[angler.equippedRodId] ?? FISHING_RODS_20[0];
    const owned = angler.ownedRods[rod.id] ?? {
      upgradeLevel: 0,
      durability: rod.maxDurability,
    };
    if (owned.durability <= 0) {
      if (rod.priceCoins === 0) {
        setAngler((prev) => ({
          ...prev,
          rodEquippedInHand: true,
          ownedRods: {
            ...prev.ownedRods,
            [rod.id]: {
              ...owned,
              durability: computeEffectiveRodStats(rod, owned.upgradeLevel)
                .maxDurability,
            },
          },
        }));
      } else {
        showToast(
          `🔧 ${rod.name} đã hết độ bền — hãy bấm "Sửa cần" trên thanh cần câu hoặc trong Túi đồ nhé!`,
          3400
        );
        return;
      }
    }

    const onSeaCraft =
      (isDriving &&
        (CITY_FLEET_BY_ID[activeCraftId]?.domain === "sea" ||
          isPositionAtSea(self.x, self.z, ZONE_BOUNDS.city))) ||
      Boolean(passengerOfUserId && isPositionAtSea(self.x, self.z, ZONE_BOUNDS.city));

    const waterCtx = detectFishingWaterContext({
      x: self.x,
      z: self.z,
      yaw: self.yaw,
      islandBounds: ZONE_BOUNDS.city,
      isOnBoatOrSea: onSeaCraft,
      isDiving,
    });

    if (!waterCtx.canCast) {
      showToast(
        "🌊 Hãy đứng gần Bãi biển, Cầu cảng hoặc lái Tàu/Du thuyền ra biển rồi nhấn [E] để quăng cần nhé!",
        3200
      );
      return;
    }

    if (heldPropId) {
      setHeldPropId(null);
      setThrowAimMode(false);
    }
    if (!angler.rodEquippedInHand) {
      setAngler((prev) => ({ ...prev, rodEquippedInHand: true }));
    }

    if (fishingBiteTimerRef.current !== null) {
      window.clearTimeout(fishingBiteTimerRef.current);
    }

    const eff = computeEffectiveRodStats(rod, owned.upgradeLevel);
    const bait = FISHING_BAIT_BY_ID[angler.selectedBaitId] ?? FISHING_BAITS[0];
    const waitMs = Math.max(
      950,
      Math.round(2700 * (1 - Math.min(0.62, (eff.biteSpeedBonus + bait.biteSpeedBonus) * 0.55)))
    );

    setLiveFishingSession({
      phase: "waiting",
      spotLabel: waterCtx.spotLabel,
      bobberX: waterCtx.bobberX,
      bobberY: waterCtx.bobberY,
      bobberZ: waterCtx.bobberZ,
      caughtItems: [],
      newRecordSpeciesIds: [],
    });
    classroomAudio.play("quiz_tick");

    fishingBiteTimerRef.current = window.setTimeout(() => {
      fishingBiteTimerRef.current = null;
      classroomAudio.play("bell");
      setLiveFishingSession((prev) =>
        prev && prev.phase === "waiting" ? { ...prev, phase: "bite" } : prev
      );
    }, waitMs);
  }, [
    activeCraftId,
    angler.equippedRodId,
    angler.ownedRods,
    angler.rodEquippedInHand,
    angler.selectedBaitId,
    heldPropId,
    isDiving,
    isDriving,
    passengerOfUserId,
    showToast,
  ]);

  const handleHookFishingBite = useCallback(() => {
    classroomAudio.play("quiz_tick");
    setLiveFishingSession((prev) =>
      prev && prev.phase === "bite" ? { ...prev, phase: "reeling" } : prev
    );
  }, []);

  const handleReelFishingPull = useCallback(
    (accuracyScore: number) => {
      const self = selfPlayerRef.current;
      const rod = FISHING_ROD_BY_ID[angler.equippedRodId] ?? FISHING_RODS_20[0];
      const owned = angler.ownedRods[rod.id] ?? {
        upgradeLevel: 0,
        durability: rod.maxDurability,
      };
      let activeBait =
        FISHING_BAIT_BY_ID[angler.selectedBaitId] ?? FISHING_BAITS[0];
      if (!activeBait.infiniteFree && (angler.baits[activeBait.id] ?? 0) <= 0) {
        activeBait = FISHING_BAIT_BY_ID.crumb;
      }

      const onSeaCraft =
        (isDriving &&
          (CITY_FLEET_BY_ID[activeCraftId]?.domain === "sea" ||
            isPositionAtSea(self.x, self.z, ZONE_BOUNDS.city))) ||
        Boolean(
          passengerOfUserId && isPositionAtSea(self.x, self.z, ZONE_BOUNDS.city)
        );
      const waterCtx = detectFishingWaterContext({
        x: self.x,
        z: self.z,
        yaw: self.yaw,
        islandBounds: ZONE_BOUNDS.city,
        isOnBoatOrSea: onSeaCraft,
        isDiving,
      });

      const rolled = rollRealFishCatch({
        rod,
        upgradeLevel: owned.upgradeLevel,
        bait: activeBait,
        habitat: waterCtx.habitat,
        accuracyScore,
        seed: Date.now() + Math.round(accuracyScore * 1000),
      });

      const newRecords: string[] = [];
      for (const item of rolled.items) {
        const prevBest = angler.bestWeightBySpecies[item.speciesId] ?? 0;
        if (item.weightKg > prevBest) {
          newRecords.push(item.speciesId);
        }
      }

      setAngler((prev) => {
        const curRodState = prev.ownedRods[rod.id] ?? {
          upgradeLevel: 0,
          durability: rod.maxDurability,
        };
        const nextDur = Math.max(0, curRodState.durability - rolled.durabilityCost);
        const nextBaits = { ...prev.baits };
        let nextSelectedBait = prev.selectedBaitId;
        if (!activeBait.infiniteFree) {
          nextBaits[activeBait.id] = Math.max(0, (nextBaits[activeBait.id] ?? 0) - 1);
          if (nextBaits[activeBait.id] <= 0) {
            nextSelectedBait = nextBaits.earthworm > 0 ? "earthworm" : "crumb";
          }
        }

        const nextDiscoveredSpecies = Array.from(
          new Set([
            ...prev.discoveredSpeciesIds,
            ...rolled.items.map((i) => i.speciesId),
          ])
        );
        const nextDiscoveredMuts = Array.from(
          new Set([
            ...prev.discoveredMutations,
            ...rolled.items.map((i) => i.mutationId),
          ])
        );
        const nextBestWeights = { ...prev.bestWeightBySpecies };
        for (const item of rolled.items) {
          if (item.weightKg > (nextBestWeights[item.speciesId] ?? 0)) {
            nextBestWeights[item.speciesId] = item.weightKg;
          }
        }

        return {
          ...prev,
          selectedBaitId: nextSelectedBait,
          ownedRods: {
            ...prev.ownedRods,
            [rod.id]: {
              ...curRodState,
              durability: nextDur,
            },
          },
          baits: nextBaits,
          fishBasket: [...rolled.items, ...prev.fishBasket].slice(0, 250),
          discoveredSpeciesIds: nextDiscoveredSpecies,
          discoveredMutations: nextDiscoveredMuts,
          bestWeightBySpecies: nextBestWeights,
          totalFishCaught: prev.totalFishCaught + rolled.items.length,
        };
      });

      setLiveFishingSession((prev) =>
        prev
          ? {
              ...prev,
              phase: "caught",
              caughtItems: rolled.items,
              newRecordSpeciesIds: newRecords,
            }
          : null
      );

      const topFish = rolled.items[0];
      const sp = topFish ? REAL_FISH_BY_ID[topFish.speciesId] : null;
      const mut = topFish ? FISH_MUTATION_BY_ID[topFish.mutationId] : null;
      const isExciting =
        Boolean(mut && mut.id !== "normal" && mut.priceMultiplier >= 2.4) ||
        sp?.rarity === "epic" ||
        sp?.rarity === "mythic";

      classroomAudio.play(isExciting ? "fireworks" : "gem_pickup");
      if (isExciting && topFish && sp) {
        const mutTag =
          mut && mut.id !== "normal" ? `${mut.shortBadge} ` : "";
        sendSpeech(
          `🎣 Vừa câu được ${mutTag}${sp.emoji} ${sp.name} nặng ${topFish.weightKg} kg (trị giá ${topFish.sellCoins} Xu)!`,
          true
        );
        triggerEmote("fireworks");
      }
    },
    [
      activeCraftId,
      angler.baits,
      angler.bestWeightBySpecies,
      angler.equippedRodId,
      angler.ownedRods,
      angler.selectedBaitId,
      isDiving,
      isDriving,
      passengerOfUserId,
      sendSpeech,
      triggerEmote,
    ]
  );

  const handleOpenAnglerBackpack = useCallback(
    (tab: AnglerDialogTab = "my_rods") => {
      setAnglerBackpackTab(tab);
      setAnglerBackpackOpen(true);
    },
    []
  );

  const handleEquipOwnedRod = useCallback(
    (rodId: string) => {
      const rod = FISHING_ROD_BY_ID[rodId];
      if (!rod || !angler.ownedRods[rodId]) return;
      if (heldPropId) {
        setHeldPropId(null);
        setThrowAimMode(false);
      }
      setAngler((prev) => ({
        ...prev,
        equippedRodId: rodId,
        rodEquippedInHand:
          prev.equippedRodId === rodId ? !prev.rodEquippedInHand : true,
      }));
      classroomAudio.play("gem_pickup");
    },
    [angler.ownedRods, heldPropId]
  );

  const handleBuyFishingRod = useCallback(
    (rodId: string) => {
      const rod = FISHING_ROD_BY_ID[rodId];
      if (!rod || angler.ownedRods[rodId]) return;
      if (passport.coins < rod.priceCoins) {
        showToast("💰 Chưa đủ Xu — hãy câu và bán thêm cá nhé!");
        return;
      }
      if (heldPropId) {
        setHeldPropId(null);
        setThrowAimMode(false);
      }
      setPassport((prev) => ({
        ...prev,
        coins: Math.max(0, prev.coins - rod.priceCoins),
      }));
      setAngler((prev) => ({
        ...prev,
        equippedRodId: rod.id,
        rodEquippedInHand: true,
        ownedRods: {
          ...prev.ownedRods,
          [rod.id]: {
            upgradeLevel: 0,
            durability: rod.maxDurability,
          },
        },
      }));
      classroomAudio.play("fireworks");
      showToast(
        `🎉 Đã sở hữu & cầm lên tay ${rod.emoji} ${rod.name} (Bậc ${rod.tier}/20)!`,
        3600
      );
      if (rod.tier >= 10) {
        sendSpeech(
          `🎣 Vừa tậu Cần Câu Bậc ${rod.tier}/20: ${rod.emoji} ${rod.name}!`,
          true
        );
      }
    },
    [angler.ownedRods, heldPropId, passport.coins, sendSpeech, showToast]
  );

  const handleUpgradeFishingRod = useCallback(
    (rodId: string) => {
      const rod = FISHING_ROD_BY_ID[rodId];
      const st = angler.ownedRods[rodId];
      if (!rod || !st) return;
      const cost = computeRodUpgradeCost(rod, st.upgradeLevel);
      if (cost === null || passport.coins < cost) return;
      const nextLv = st.upgradeLevel + 1;
      const nextEff = computeEffectiveRodStats(rod, nextLv);
      setPassport((prev) => ({
        ...prev,
        coins: Math.max(0, prev.coins - cost),
      }));
      setAngler((prev) => ({
        ...prev,
        ownedRods: {
          ...prev.ownedRods,
          [rodId]: {
            upgradeLevel: nextLv,
            durability: nextEff.maxDurability,
          },
        },
      }));
      classroomAudio.play("fireworks");
      showToast(
        `⬆️ Đã cường hóa ${rod.emoji} ${rod.name} lên +${nextLv} (Độ bền đầy ${nextEff.maxDurability})!`,
        3200
      );
    },
    [angler.ownedRods, passport.coins, showToast]
  );

  const handleRepairFishingRod = useCallback(
    (rodId: string) => {
      const rod = FISHING_ROD_BY_ID[rodId];
      const st = angler.ownedRods[rodId];
      if (!rod || !st) return;
      const eff = computeEffectiveRodStats(rod, st.upgradeLevel);
      const cost = computeRodRepairCost(rod, st.durability, eff.maxDurability);
      if (passport.coins < cost) {
        showToast("💰 Không đủ Xu sửa cần!");
        return;
      }
      if (cost > 0) {
        setPassport((prev) => ({
          ...prev,
          coins: Math.max(0, prev.coins - cost),
        }));
      }
      setAngler((prev) => ({
        ...prev,
        ownedRods: {
          ...prev.ownedRods,
          [rodId]: {
            ...st,
            durability: eff.maxDurability,
          },
        },
      }));
      classroomAudio.play("gem_pickup");
      showToast(`🔧 Đã sửa 100% ${rod.name}!`, 2200);
    },
    [angler.ownedRods, passport.coins, showToast]
  );

  const handleSelectFishingBait = useCallback((baitId: FishingBaitId) => {
    setAngler((prev) => ({ ...prev, selectedBaitId: baitId }));
    classroomAudio.play("quiz_tick");
  }, []);

  const handleCycleFishingBait = useCallback(() => {
    const available = FISHING_BAITS.filter(
      (b) => b.infiniteFree || (angler.baits[b.id] ?? 0) > 0
    );
    if (available.length <= 1) return;
    const idx = available.findIndex((b) => b.id === angler.selectedBaitId);
    const next = available[(idx + 1) % available.length] ?? available[0];
    setAngler((prev) => ({ ...prev, selectedBaitId: next.id }));
    classroomAudio.play("quiz_tick");
  }, [angler.baits, angler.selectedBaitId]);

  const handleBuyFishingBaitPack = useCallback(
    (baitId: FishingBaitId, single = false) => {
      const bait = FISHING_BAIT_BY_ID[baitId];
      if (!bait || bait.infiniteFree) return;
      const price = single ? bait.unitPriceCoins : bait.packPriceCoins;
      const qty = single ? 1 : bait.packCount;
      if (passport.coins < price) return;
      setPassport((prev) => ({
        ...prev,
        coins: Math.max(0, prev.coins - price),
      }));
      setAngler((prev) => ({
        ...prev,
        selectedBaitId: baitId,
        baits: {
          ...prev.baits,
          [baitId]: (prev.baits[baitId] ?? 0) + qty,
        },
      }));
      classroomAudio.play("gem_pickup");
      showToast(`🪱 Đã mua +${qty} ${bait.emoji} ${bait.name}!`, 2200);
    },
    [passport.coins, showToast]
  );

  const handleSellSingleFish = useCallback(
    (uid: string) => {
      const target = angler.fishBasket.find((f) => f.uid === uid && !f.locked);
      if (!target) return;
      const self = selfPlayerRef.current;
      const nearHarbor = isNearHarborTackleShop(self.x, self.z);
      const earned = nearHarbor
        ? Math.round(target.sellCoins * 1.15)
        : target.sellCoins;
      setPassport((prev) => ({
        ...prev,
        coins: prev.coins + earned,
        xp: prev.xp + Math.max(5, Math.round(earned * 0.25)),
      }));
      setAngler((prev) => ({
        ...prev,
        fishBasket: prev.fishBasket.filter((f) => f.uid !== uid),
        totalCoinsEarnedFromFish: prev.totalCoinsEarnedFromFish + earned,
      }));
      classroomAudio.play("gem_pickup");
    },
    [angler.fishBasket]
  );

  const handleSellBatchFish = useCallback(
    (onlyNormalAndCommon: boolean) => {
      const self = selfPlayerRef.current;
      const nearHarbor = isNearHarborTackleShop(self.x, self.z);
      const sale = computeFishSaleTotal(angler.fishBasket, {
        onlyNormalAndCommon,
        nearHarborBonus: nearHarbor,
      });
      if (sale.soldUids.length === 0) return;
      const soldSet = new Set(sale.soldUids);
      setPassport((prev) => ({
        ...prev,
        coins: prev.coins + sale.totalCoins,
        xp: prev.xp + Math.max(10, Math.round(sale.totalCoins * 0.2)),
      }));
      setAngler((prev) => ({
        ...prev,
        fishBasket: prev.fishBasket.filter((f) => !soldSet.has(f.uid)),
        totalCoinsEarnedFromFish:
          prev.totalCoinsEarnedFromFish + sale.totalCoins,
      }));
      classroomAudio.play("fireworks");
      showToast(
        `💰 Đã bán ${sale.soldUids.length} con cá nhận +${sale.totalCoins.toLocaleString(
          "vi-VN"
        )} Xu${sale.bonusCoins > 0 ? ` (gồm +${sale.bonusCoins} Xu thưởng Bến Cảng!)` : ""}!`,
        3600
      );
    },
    [angler.fishBasket, showToast]
  );

  const handleToggleLockFish = useCallback((uid: string) => {
    setAngler((prev) => ({
      ...prev,
      fishBasket: prev.fishBasket.map((f) =>
        f.uid === uid ? { ...f, locked: !f.locked } : f
      ),
    }));
  }, []);

  const handleOpenFishingDefault = useCallback(() => {
    handleStartFishingCast();
  }, [handleStartFishingCast]);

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
      showToast(`🚌 Đã tới ${dest.name}!`, 2200);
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

  const handleBoardShuttle = useCallback(
    (shuttleId: string) => {
      const targetStopId =
        shuttleId === "shuttle-beach" ? "bus-beach" : "bus-academy";
      const dest =
        CITY_BUS_STOPS.find((s) => s.id === targetStopId) ?? CITY_BUS_STOPS[0];
      classroomAudio.play("turbo");
      setIsDriving(false);
      commandApiRef.current?.teleportSelf(dest.dropX, dest.dropZ, 0, null, "city");
      advanceCityQuest("city_transit");
      showToast(
        `🚌 Đã lên Xe Điện Tự Hành đi thẳng tới ${dest.name}!`,
        2800
      );
    },
    [advanceCityQuest, showToast]
  );

  const handleIceCreamCart = useCallback(() => {
    const flavors = [
      "🍦 Kem Ốc Quế Dâu - Vani mát lạnh",
      "🍫 Kem Sô-cô-la Hạnh nhân giòn tan",
      "🍵 Kem Matcha Đậu đỏ Nhật Bản",
      "🥭 Kem Xoài Nhiệt đới tươi mát",
    ];
    const pick = flavors[Math.floor(Math.random() * flavors.length)];
    classroomAudio.play("gem_pickup");
    equipFreshDrinkProp("ice_cream");
    showToast(`🍦 Đã nhận ${pick}!`, 2400);
  }, [equipFreshDrinkProp, showToast]);

  const handlePoolBar = useCallback(() => {
    const drinks = [
      "🥥 Dừa Tươi Hồ Bơi Resort mát rượi",
      "🍍 Sinh tố Dứa Nhiệt Đới ngọt thanh",
      "🍉 Nước Ép Dưa Hấu Đá Tuyết",
      "🍊 Cocktail Cam Đào Không Cồn",
    ];
    const pick = drinks[Math.floor(Math.random() * drinks.length)];
    classroomAudio.play("gem_pickup");
    equipFreshDrinkProp("coconut_drink");
    showToast(`🥥 Đã nhận ${pick}!`, 2400);
  }, [equipFreshDrinkProp, showToast]);

  const handleBoardCraft = useCallback(
    (craftId: CityFleetCraftId, customDock?: HarborDockDef) => {
      if (effectiveZone !== "city") return;
      const craft = CITY_FLEET_BY_ID[craftId];
      if (!craft) return;
      if (selfPlayerRef.current.seatedAt) {
        commandApiRef.current?.standUp();
      }
      const self = selfPlayerRef.current;
      const currentlyAtSea = isPositionAtSea(self.x, self.z, ZONE_BOUNDS.city);

      setIsDiving(false);
      setSeaScooterOn(false);
      setPassengerOfUserId(null);
      setActiveCraftId(craftId);
      setIsDriving(true);
      classroomAudio.play("turbo");
      advanceCityQuest("city_transit");

      if (craft.domain === "sea" || craft.domain === "submersible") {
        const shoreNow = evaluateOceanSurfaceAndShore({
          x: self.x,
          z: self.z,
          islandBounds: ZONE_BOUNDS.city,
          isDiving: false,
        });
        const standingOnDryLandOrIsland =
          !currentlyAtSea || shoreNow.onDryGround || Boolean(customDock);
        if (standingOnDryLandOrIsland) {
          const berth = customDock ?? findNearestLandingShore(self.x, self.z);
          commandApiRef.current?.teleportSelf(
            berth.seaX,
            berth.seaZ,
            berth.seaYaw,
            null,
            "city"
          );
          showToast(
            craft.domain === "submersible"
              ? `${craft.emoji} Đang lái ${craft.shortName} (-6.2m)`
              : `${craft.emoji} Đã hạ thủy ${craft.shortName}`,
            2400
          );
        } else {
          showToast(
            `${craft.emoji} Đã chuyển sang ${craft.shortName}`,
            2000
          );
        }
      } else if (craft.domain === "land" || craft.domain === "rail") {
        if (currentlyAtSea) {
          const dock = findNearestHarborDock(self.x, self.z);
          commandApiRef.current?.teleportSelf(
            dock.landX,
            dock.landZ,
            dock.landYaw,
            null,
            "city"
          );
        }
        showToast(`${craft.emoji} Đang lái ${craft.shortName}`, 2000);
      } else {
        showToast(`${craft.emoji} Đang lái ${craft.shortName}`, 2200);
      }
    },
    [advanceCityQuest, effectiveZone, showToast]
  );

  const handleDisembarkToShore = useCallback(() => {
    const self = selfPlayerRef.current;
    const currentlyAtSea = isPositionAtSea(self.x, self.z, ZONE_BOUNDS.city);
    setIsDriving(false);
    setIsDiving(false);
    setSeaScooterOn(false);
    if (currentlyAtSea) {
      const berth = findNearestLandingShore(self.x, self.z);
      commandApiRef.current?.teleportSelf(
        berth.landX,
        berth.landZ,
        berth.landYaw,
        null,
        "city"
      );
      classroomAudio.play("step");
      showToast(
        berth.isArchipelago
          ? `🇻🇳 Đã lên đảo ${berth.name}!`
          : `⚓ Đã lên bờ ${berth.name}!`,
        2200
      );
    } else {
      showToast("🚶 Đã xuống xe", 1600);
    }
  }, [showToast]);

  const handleToggleVehicleOrBoat = useCallback(() => {
    if (effectiveZone !== "city" || selfPlayerRef.current.seatedAt) return;
    if (isDriving) {
      handleDisembarkToShore();
    } else {
      handleBoardCraft(activeCraftId);
    }
  }, [activeCraftId, effectiveZone, handleBoardCraft, handleDisembarkToShore, isDriving]);

  const handleDiscoverSeaBuoy = useCallback(
    (_buoyId: string, buoyLabel: string) => {
      setPassport((prev) => ({
        ...prev,
        coins: prev.coins + 15,
        xp: prev.xp + 20,
      }));
      triggerEmote("fireworks");
      showToast(`⚓ Khám phá Hải trình Biển: ${buoyLabel} (+15 Xu · +20 XP)!`, 3600);
    },
    [showToast, triggerEmote]
  );

  const handleOpenVenueHub = useCallback(
    (venueId: CityVenueHubId) => {
      setShowEmoteMenu(false);
      setShowChatMenu(false);
      setActiveDeskSeatId(null);
      setArcadeModal(null);
      setVscodeOpen(false);
      setActiveSeatActivityId(null);
      setPvpOpen(false);
      setSoccer357Open(false);
      setActiveVenueHub(venueId);
      advanceCityQuest("outdoor_sport");
    },
    [advanceCityQuest]
  );

  const handleOpenSoccerBoard = useCallback(() => {
    setShowEmoteMenu(false);
    setShowChatMenu(false);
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
        setIsDiving(false);
        commandApiRef.current?.sitAtNearestOrSeat(seatId);
      }
      setShowEmoteMenu(false);
      setShowChatMenu(false);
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

  const handleToggleOceanDive = useCallback(() => {
    if (effectiveZone !== "city" || selfPlayerRef.current.seatedAt) return;

    if (isDriving && activeCraftId === "nautilus_sub") {
      handleDisembarkToShore();
      return;
    }

    if (isDiving) {
      setIsDiving(false);
      setSeaScooterOn(false);
      classroomAudio.play("jump");
      showToast("🌊 Đã nổi lên mặt biển!", 2000);
      return;
    }

    setPassengerOfUserId(null);
    if (isDriving) {
      setIsDriving(false);
    }

    const self = selfPlayerRef.current;
    const diveEntry = computeSafeDeepDiveEntry(
      self.x,
      self.z,
      ZONE_BOUNDS.city
    );
    if (diveEntry.needTeleport) {
      commandApiRef.current?.teleportSelf(
        diveEntry.targetX,
        diveEntry.targetZ,
        self.yaw,
        null,
        "city"
      );
      setDiveTelemetry((prev) => ({
        ...prev,
        atSeaWater: true,
        x: diveEntry.targetX,
        z: diveEntry.targetZ,
      }));
    }
    setIsDiving(true);
    classroomAudio.play("turbo");
    advanceCityQuest("outdoor_sport");
    showToast(
      "🤿 Đã mặc Đồ Lặn Scuba lặn xuống Đáy Đại Dương (-6.8m) — Bơi vào bất kỳ bãi cát bờ biển / bờ đảo nào sẽ tự động ngoi lên!",
      3800
    );
  }, [
    activeCraftId,
    advanceCityQuest,
    effectiveZone,
    handleDisembarkToShore,
    isDiving,
    isDriving,
    showToast,
  ]);

  const handleCollectUnderwaterRelic = useCallback(
    (relic: UnderwaterRelicDef) => {
      let isFirstTime = false;
      setCollectedRelicIds((prev) => {
        if (prev.includes(relic.id)) return prev;
        isFirstTime = true;
        const next = [...prev, relic.id];
        try {
          window.localStorage.setItem(
            `codeluma_ocean_relics_${roomData.classId}`,
            JSON.stringify(next)
          );
        } catch {
          // ignore
        }
        return next;
      });
      classroomAudio.play("fireworks");
      triggerEmote("fireworks");
      if (isFirstTime) {
        setPassport((p) => ({
          ...p,
          coins: p.coins + relic.rewardCoins,
          xp: p.xp + relic.rewardXp,
        }));
        sendSpeech(
          `🤿 Vừa trục vớt Cổ vật Đáy biển: ${relic.emoji} ${relic.name} (+${relic.rewardCoins} Xu)!`,
          true
        );
      }
      showToast(
        `${relic.emoji} ${relic.name} (+${relic.rewardCoins} Xu): ${relic.knowledgeFact}`,
        5200
      );
    },
    [roomData.classId, sendSpeech, showToast, triggerEmote]
  );

  const handleScanUnderwaterMegafauna = useCallback(
    (mega: UnderwaterMegafaunaDef) => {
      let isFirstTime = false;
      setScannedMegafaunaIds((prev) => {
        if (prev.includes(mega.id)) return prev;
        isFirstTime = true;
        const next = [...prev, mega.id];
        try {
          window.localStorage.setItem(
            `codeluma_ocean_fauna_${roomData.classId}`,
            JSON.stringify(next)
          );
        } catch {
          // ignore
        }
        return next;
      });
      classroomAudio.play("shutter");
      triggerEmote("heart");
      if (isFirstTime) {
        setPassport((p) => ({
          ...p,
          coins: p.coins + mega.rewardCoins,
          xp: p.xp + mega.rewardCoins,
        }));
        sendSpeech(
          `🐋 Đã chụp ảnh & ghi chép ${mega.emoji} ${mega.name} (+${mega.rewardCoins} Xu) dưới Đáy Đại Dương!`,
          true
        );
      }
      showToast(`${mega.emoji} ${mega.name}: ${mega.bioFact}`, 5200);
    },
    [roomData.classId, sendSpeech, showToast, triggerEmote]
  );

  const handleOceanDiveStatusTick = useCallback(
    (payload: {
      atSeaWater: boolean;
      depthMeters: number;
      oxygenPct: number;
      oxygenRefilled: boolean;
      oxygenDepleted: boolean;
      x: number;
      z: number;
    }) => {
      if (payload.oxygenRefilled) {
        classroomAudio.play("gem_pickup");
        showToast(
          "🫧 Đã nạp đầy 100% Bình Dưỡng Khí từ Mạch Khí Thủy Nhiệt Đại Dương!",
          2600
        );
      }
      if (payload.oxygenDepleted) {
        setIsDiving(false);
        setSeaScooterOn(false);
        classroomAudio.play("jump_pad");
        showToast(
          "🫧 Bình dưỡng khí đã cạn — Áo phao tự động đưa bạn nổi lên mặt biển an toàn!",
          3800
        );
      }
      const now = performance.now();
      if (
        now - lastDiveHudSyncRef.current > 220 ||
        payload.oxygenRefilled ||
        payload.oxygenDepleted
      ) {
        lastDiveHudSyncRef.current = now;
        setDiveTelemetry((prev) => {
          if (
            prev.atSeaWater === payload.atSeaWater &&
            Math.abs(prev.depthMeters - payload.depthMeters) < 0.12 &&
            Math.abs(prev.oxygenPct - payload.oxygenPct) < 0.8 &&
            Math.hypot(prev.x - payload.x, prev.z - payload.z) < 1.2
          ) {
            return prev;
          }
          return {
            atSeaWater: payload.atSeaWater,
            depthMeters: payload.depthMeters,
            oxygenPct: payload.oxygenPct,
            x: payload.x,
            z: payload.z,
          };
        });
      }
    },
    [showToast]
  );

  const handleAutoExitDiveToLand = useCallback(() => {
    setIsDiving(false);
    setSeaScooterOn(false);
    classroomAudio.play("jump");
    showToast(
      "🏖️ Đã tự động ngoi lên mặt nước khi bơi vào vùng bờ nông!",
      2400
    );
  }, [showToast]);

  const handleWarpToVietnamArchipelago = useCallback(
    (archId: VietnamArchipelagoId) => {
      if (effectiveZone !== "city") return;
      const arch =
        VIETNAM_ARCHIPELAGO_BY_ID[archId] ?? VIETNAM_SEA_ARCHIPELAGOS[0];
      if (selfPlayerRef.current.seatedAt) {
        commandApiRef.current?.standUp();
      }
      setPassengerOfUserId(null);
      setOceanJournalOpen(false);
      setIsDriving(false);
      setIsDiving(false);
      setSeaScooterOn(false);
      commandApiRef.current?.teleportSelf(
        arch.pierLandX,
        arch.pierLandZ,
        arch.pierYaw,
        null,
        "city"
      );
      setDiveTelemetry((prev) => ({
        ...prev,
        atSeaWater: true,
        x: arch.pierLandX,
        z: arch.pierLandZ,
      }));
      classroomAudio.play("bell");
      showToast(
        `${arch.emoji} Đã đặt chân lên ${arch.name} (${arch.coordBadge}) — Tiến tới Cột Mốc Chủ Quyền nhấn [E] để chào cờ!`,
        4400
      );
    },
    [effectiveZone, showToast]
  );

  const handleVisitVietnamArchipelago = useCallback(
    (arch: VietnamArchipelagoDef) => {
      let isFirstVisit = false;
      setVisitedArchipelagoIds((prev) => {
        if (prev.includes(arch.id)) return prev;
        isFirstVisit = true;
        const next = [...prev, arch.id];
        try {
          window.localStorage.setItem(
            `codeluma_vn_archipelagos_${roomData.classId}`,
            JSON.stringify(next)
          );
        } catch {
          // ignore
        }
        return next;
      });
      classroomAudio.play("fireworks");
      triggerEmote("fireworks");
      if (isFirstVisit) {
        setPassport((p) => ({
          ...p,
          coins: p.coins + arch.rewardCoins,
          xp: p.xp + arch.rewardXp,
        }));
        sendSpeech(
          `🇻🇳 Em vừa đặt chân chào cờ tại ${arch.sovereigntyTitle} (${arch.coordBadge})!`,
          true
        );
      }
      showToast(
        `${arch.emoji} ${arch.sovereigntyTitle} (+${arch.rewardCoins} Xu): ${arch.heritageFact}`,
        5800
      );
    },
    [roomData.classId, sendSpeech, showToast, triggerEmote]
  );

  const [activeElevator, setActiveElevator] =
    useState<BuildingElevatorDef | null>(null);
  const [activeIndoorStore, setActiveIndoorStore] =
    useState<CityIndoorStoreDef | null>(null);

  const handleOpenElevator = useCallback(
    (elevatorId: BuildingElevatorDef["id"]) => {
      const elev = CITY_ELEVATOR_BY_ID[elevatorId];
      if (!elev) return;
      classroomAudio.play("quiz_tick");
      setActiveElevator(elev);
    },
    []
  );

  const handleSelectElevatorFloor = useCallback(
    (elev: BuildingElevatorDef, floor: BuildingFloorOption) => {
      setActiveElevator(null);
      setIsDriving(false);
      setIsDiving(false);
      setPassengerOfUserId(null);
      commandApiRef.current?.teleportSelf(
        floor.landingX,
        floor.landingZ,
        floor.landingYaw,
        null,
        "city",
        floor.y
      );
      classroomAudio.play("bell");
      showToast(
        `🛗 Đã lên ${floor.shortLabel} · ${elev.emoji} ${elev.buildingName} (${floor.title})!`,
        3200
      );
    },
    [showToast]
  );

  const handleOpenIndoorStore = useCallback((storeId: string) => {
    const store = CITY_INDOOR_STORE_BY_ID[storeId];
    if (!store) return;
    if (store.actionKind === "open_avatar_studio") {
      classroomAudio.play("gem_pickup");
      setAvatarStudioOpen(true);
      return;
    }
    if (store.actionKind === "open_vscode_ide") {
      classroomAudio.play("quiz_tick");
      setVscodeOpen(true);
      return;
    }
    classroomAudio.play("quiz_tick");
    setActiveIndoorStore(store);
  }, []);

  const handleClaimMallOffer = useCallback(
    (store: CityIndoorStoreDef, offer: MallShopOfferItem) => {
      if (passport.coins < offer.priceCoins) {
        showToast("🪙 Chưa đủ Xu!");
        return;
      }
      if (offer.priceCoins > 0) {
        setPassport((prev) => ({
          ...prev,
          coins: Math.max(0, prev.coins - offer.priceCoins),
        }));
      }
      equipFreshDrinkProp(offer.propKind);
      setActiveIndoorStore(null);
      classroomAudio.play("gem_pickup");
      showToast(offer.toast, 3400);
      sendSpeech(`${offer.emoji} Vừa ghé ${store.name} rinh ${offer.name}!`, true);
    },
    [equipFreshDrinkProp, passport.coins, sendSpeech, showToast]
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
    if (self.seatedAt?.startsWith("seat-bball-")) {
      handleOpenVenueHub("basketball_court");
      return;
    }
    if (self.seatedAt?.startsWith("seat-racquet-")) {
      handleOpenVenueHub("racquet_court");
      return;
    }
    if (self.seatedAt?.startsWith("seat-carnival-")) {
      handleOpenVenueHub("carnival_hub");
      return;
    }
    if (self.seatedAt?.startsWith("seat-market-")) {
      handleOpenVenueHub("night_market");
      return;
    }
    // Đang ngồi tại bất kỳ vị trí nào khác (Bàn đọc sách, Lab AI, Cafe, Hội trường, Sân thượng, Sofa, Bàn GV) → bấm E mở hoạt động tương tác riêng!
    if (self.seatedAt && getSeatActivity(self.seatedAt)) {
      setShowEmoteMenu(false);
      setShowChatMenu(false);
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
    if (!nearestHint) {
      if (
        effectiveZone === "city" &&
        Math.hypot(
          self.x - HARBOR_TACKLE_SHOP_POS.x,
          self.z - HARBOR_TACKLE_SHOP_POS.z
        ) <= 4.5
      ) {
        handleOpenAnglerBackpack(
          angler.fishBasket.length > 0 ? "basket" : "rod_shop"
        );
        return;
      }
      if (angler.rodEquippedInHand) {
        handleStartFishingCast();
      }
      return;
    }
    if (
      angler.rodEquippedInHand &&
      nearestHint.kind === "fishing_spot"
    ) {
      handleStartFishingCast();
      return;
    }
    switch (nearestHint.kind) {
      case "seat": {
        setIsDriving(false);
        setIsDiving(false);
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
            "⚽ Đã ngồi vào Khu Kỹ Thuật — nhấn [E] lần nữa để mở Bảng Sân Bóng Đá!"
          );
        } else if (
          nearestHint.id.startsWith("seat-bball-") ||
          nearestHint.id.startsWith("seat-racquet-") ||
          nearestHint.id.startsWith("seat-carnival-") ||
          nearestHint.id.startsWith("seat-market-")
        ) {
          showToast(
            "🏟️ Đã ngồi xuống — nhấn [E] lần nữa để mở hoạt động Thể thao / Giải trí tại đây!"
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
        equipFreshDrinkProp("boba_cup");
        showToast("🧋 Đã cầm 1 ly trà sữa CodeLuma cực mát trên tay!");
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
      case "city_shuttle":
        handleBoardShuttle(nearestHint.id);
        break;
      case "grabbable_prop":
        handleGrabProp(nearestHint.id);
        break;
      case "city_venue":
        handleOpenVenueHub(nearestHint.id as CityVenueHubId);
        break;
      case "fleet_craft":
        handleBoardCraft(nearestHint.id as CityFleetCraftId);
        break;
      case "co_ride_vehicle": {
        const driver = remotePlayersRef.current[nearestHint.id];
        if (driver && driver.isDriving && driver.vehicleId) {
          const cap = getCraftPassengerCapacity(driver.vehicleId);
          const currentPassengers = Object.values(
            remotePlayersRef.current
          ).filter((p) => p.passengerOfUserId === driver.userId).length;
          if (currentPassengers >= cap) {
            showToast("😅 Phương tiện này đã kín ghế hành khách mất rồi!");
          } else {
            setIsDriving(false);
            setIsDiving(false);
            setPassengerOfUserId(driver.userId);
            setPassengerSeatIndex(currentPassengers);
            classroomAudio.play("turbo");
            const meta =
              CITY_FLEET_BY_ID[driver.vehicleId as CityFleetCraftId];
            showToast(
              `${meta?.emoji ?? "🚗"} Đã lên đi chung ${meta?.shortName ?? "phương tiện"} với ${driver.fullName}! (Bấm W/A/S/D hoặc Space để xuống)`,
              3500
            );
          }
        }
        break;
      }
      case "grand_prix_gate":
        handleGrandPrixGateInteract(nearestHint.id as GrandPrixTrackId);
        break;
      case "bug_monster": {
        const found = bugHuntRef.current?.bugs.find(
          (b) => b.id === nearestHint.id && !b.caughtByName
        );
        if (found) setActiveCatchingBug(found);
        break;
      }
      case "fishing_spot":
        handleStartFishingCast();
        break;
      case "secret_island": {
        const foundIsl = SECRET_OFFSHORE_ISLANDS.find(
          (i) => i.id === nearestHint.id
        );
        if (foundIsl) handleClaimSecretIsland(foundIsl);
        break;
      }
      case "jam_stage_pad":
        handleSelectJamInstrument(nearestHint.id as JamInstrumentId);
        break;
      case "meteor_wish":
        handleMeteorWish();
        break;
      case "server_rack":
        setActivePatchingRackId(nearestHint.id);
        break;
      case "underwater_relic": {
        const foundRelic = UNDERWATER_RELICS.find(
          (r) => r.id === nearestHint.id
        );
        if (foundRelic) handleCollectUnderwaterRelic(foundRelic);
        break;
      }
      case "underwater_megafauna": {
        const foundMega = UNDERWATER_MEGAFAUNA.find(
          (m) => m.id === nearestHint.id
        );
        if (foundMega) handleScanUnderwaterMegafauna(foundMega);
        break;
      }
      case "vietnam_archipelago": {
        const foundArch = VIETNAM_SEA_ARCHIPELAGOS.find(
          (a) => a.id === nearestHint.id
        );
        if (foundArch) handleVisitVietnamArchipelago(foundArch);
        break;
      }
      case "street_food_stall": {
        const stall = CITY_FOOD_STALL_BY_ID[nearestHint.id];
        if (stall) handleOpenFoodStallMenu(stall);
        break;
      }
      case "roaming_vendor": {
        const vendor = ROAMING_STREET_VENDORS.find(
          (v) => v.id === nearestHint.id
        );
        if (vendor) handleOpenRoamingVendorMenu(vendor);
        break;
      }
      case "building_elevator":
        handleOpenElevator(nearestHint.id as BuildingElevatorDef["id"]);
        break;
      case "mall_store":
        handleOpenIndoorStore(nearestHint.id);
        break;
      case "photo_booth":
        triggerEmote("dance");
        showToast("📸 Sẵn sàng tạo dáng chụp ảnh kỷ niệm!");
        break;
    }
  }, [
    equipFreshDrinkProp,
    effectiveZone,
    angler.fishBasket.length,
    angler.rodEquippedInHand,
    handleAiCore,
    handleOpenAnglerBackpack,
    handleStartFishingCast,
    handleBoardCraft,
    handleBoardShuttle,
    handleBookshelfTip,
    handleClaimSecretIsland,
    handleCollectUnderwaterRelic,
    handleCoffeeBar,
    handleFountainWish,
    handleGrabProp,
    handleGrandPrixGateInteract,
    handleIceCreamCart,
    handleKoiPond,
    handleLibraryKiosk,
    handleMeteorWish,
    handleOpenElevator,
    handleOpenFoodStallMenu,
    handleOpenIndoorStore,
    handleOpenRoamingVendorMenu,
    handleOpenSoccerBoard,
    handleOpenVenueHub,
    handlePoolBar,
    handlePopcornStand,
    handleScanUnderwaterMegafauna,
    handleSelectJamInstrument,
    handleTakeBusStop,
    handleTalkNpc,
    handleToggleDoor,
    handleToggleJukebox,
    handleVendingDrink,
    handleVisitVietnamArchipelago,
    isTeacher,
    nearestHint,
    openArcadeMachine,
    openDeskStation,
    roomState.mode,
    roomState.presenterUserId,
    showToast,
    triggerEmote,
  ]);

  const handleRotateCamera90 = useCallback(
    (dir: 1 | -1, announce = false) => {
      const labels = ["Bắc 0°", "Đông 90°", "Nam 180°", "Tây 270°"] as const;
      const nextIdx =
        commandApiRef.current?.rotateCamera90(dir) ??
        (cameraAngleIdx + dir + 4) % 4;
      setCameraAngleIdx(nextIdx);
      if (announce) {
        showToast(`🧭 Góc nhìn Isometric: ${labels[nextIdx]}`, 1400);
      }
    },
    [cameraAngleIdx, showToast]
  );

  const handleResetCameraView = useCallback(() => {
    commandApiRef.current?.resetCameraView();
    setCameraAngleIdx(0);
    showToast("🧭 Đã về góc nhìn chuẩn: Bắc 0°", 1400);
  }, [showToast]);

  // Phím tắt toàn cục: 1–9 Emote, E Tương tác, C / [ / ] Xoay góc 90°, Enter mở Chat, Esc đóng popup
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
        setFleetOpen(false);
        setActiveVenueHub(null);
        setPassportOpen(false);
        setExpandedMapOpen(false);
        setThrowAimMode(false);
        setActiveNpcId(null);
        setActiveSeatActivityId(null);
        setHelpOpen(false);
        setActiveExpoProjectId(null);
        setTvMode(false);
        setShowRoster(false);
        setShowSettingsMenu(false);
        setShowEmoteMenu(false);
        setShowChatMenu(false);
        setFocusUserId(null);
        setFishingOpen(false);
        setActiveCatchingBug(null);
        setBugDexOpen(false);
        setOscarCeremonyOpen(false);
        setActivePatchingRackId(null);
        setActiveJamInstrument(null);
        setOceanJournalOpen(false);
        setStreetFoodModal(null);
        setFeedbackOpen(false);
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
        fleetOpen ||
        Boolean(activeVenueHub) ||
        passportOpen ||
        expandedMapOpen ||
        Boolean(activeNpcId) ||
        Boolean(activeSeatActivityId) ||
        activeExpoProjectId ||
        fishingOpen ||
        anglerBackpackOpen ||
        feedbackOpen ||
        Boolean(activeCatchingBug) ||
        bugDexOpen ||
        oscarCeremonyOpen ||
        Boolean(activePatchingRackId) ||
        oceanJournalOpen ||
        Boolean(streetFoodModal)
      )
        return;
      if (
        activeJamInstrument &&
        (e.code === "KeyA" ||
          e.code === "KeyS" ||
          e.code === "KeyD" ||
          e.code === "KeyF" ||
          e.code === "KeyG")
      ) {
        return;
      }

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
      if (e.code === "KeyB") {
        if (effectiveZone === "city") {
          e.preventDefault();
          setFleetOpen((v) => !v);
        }
        return;
      }
      if (e.code === "KeyV") {
        if (effectiveZone === "city" && !selfPlayerRef.current.seatedAt) {
          e.preventDefault();
          handleToggleVehicleOrBoat();
        }
        return;
      }
      if (e.code === "KeyX") {
        if (effectiveZone === "city" && !selfPlayerRef.current.seatedAt) {
          e.preventDefault();
          handleToggleOceanDive();
        }
        return;
      }
      if (e.code === "KeyM") {
        e.preventDefault();
        setExpandedMapOpen((v) => !v);
        return;
      }
      if (e.code === "KeyG") {
        e.preventDefault();
        if (heldPropId) {
          handleDropHeldProp();
        } else {
          const self = selfPlayerRef.current;
          let bestProp: GrabbablePropEntity | null = null;
          let bestD = 3.2;
          for (const p of grabbablesRef.current) {
            if (p.heldByUserId) continue;
            const d = Math.hypot(self.x - p.x, self.z - p.z);
            if (d < bestD) {
              bestD = d;
              bestProp = p;
            }
          }
          if (bestProp) {
            handleGrabProp(bestProp.id);
          }
        }
        return;
      }
      if (e.code === "KeyR" && heldPropId) {
        e.preventDefault();
        const self = selfPlayerRef.current;
        handleThrowHeldPropToPoint(
          self.x + Math.sin(self.yaw) * 7.8,
          self.z + Math.cos(self.yaw) * 7.8
        );
        return;
      }
      if (e.code === "KeyC" || e.code === "BracketRight") {
        e.preventDefault();
        handleRotateCamera90(1, true);
        return;
      }
      if (e.code === "BracketLeft") {
        e.preventDefault();
        handleRotateCamera90(-1, true);
        return;
      }
      if (e.code === "KeyI") {
        e.preventDefault();
        setAnglerBackpackOpen((v) => !v);
        return;
      }
      if (e.code === "Digit1" && !e.altKey) {
        e.preventDefault();
        handleToggleFishingRodKey1();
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
    activeJamInstrument,
    activeNpcId,
    activePatchingRackId,
    activeSeatActivityId,
    activeVenueHub,
    arcadeModal,
    anglerBackpackOpen,
    avatarStudioOpen,
    bugDexOpen,
    effectiveZone,
    expandedMapOpen,
    fishingOpen,
    feedbackOpen,
    fleetOpen,
    handleDropHeldProp,
    handleGrabProp,
    handleInteract,
    handleRotateCamera90,
    handleToggleFishingRodKey1,
    handleThrowHeldPropToPoint,
    handleToggleOceanDive,
    handleToggleVehicleOrBoat,
    heldPropId,
    helpOpen,
    oceanJournalOpen,
    oscarCeremonyOpen,
    passport.selectedVehicle,
    passportOpen,
    pvpOpen,
    showToast,
    soccer357Open,
    streetFoodModal,
    triggerEmote,
    vscodeOpen,
    whiteboardOpen,
    activeCatchingBug,
  ]);

  // Tự xếp đội hình vào khu Photo Booth (ngay tại Công viên Thành phố!) khi Thầy bấm chụp ảnh
  useEffect(() => {
    if (roomState.photoBoothCountdown === null) return;
    const targetZone: RoomZone = selectedZone === "city" ? "city" : "playground";
    setIsDriving(false);
    setIsDiving(false);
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
        roomState.activeGame.kind === "capture_flag" ||
        roomState.activeGame.kind === "glass_bridge") &&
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

    if (
      roomState.activeGame.kind === "server_rescue" &&
      roomState.activeGame.status === "active"
    ) {
      const tickTimer = window.setInterval(() => {
        broadcastRoomState((prev) => {
          if (
            prev.activeGame?.kind !== "server_rescue" ||
            prev.activeGame.status !== "active"
          ) {
            return prev;
          }
          const g = prev.activeGame;
          const now = Date.now();
          const burning = g.racks.filter((r) => r.overheating).length;
          const nextHeat = Math.min(100, g.coreHeat + burning * 1.4);
          if (now >= g.endsAt || nextHeat >= 100) {
            return {
              ...prev,
              activeGame: {
                ...g,
                coreHeat: nextHeat,
                status:
                  g.patchedCount >= g.targetPatches ? "victory" : "defeat",
              },
            };
          }
          return {
            ...prev,
            activeGame: { ...g, coreHeat: nextHeat },
          };
        });
      }, 1600);
      return () => window.clearInterval(tickTimer);
    }

    return undefined;
  }, [broadcastRoomState, isTeacher, roomState.activeGame]);

  // Chuyển pha tự động cho Đường đua F1 & Ca nô Grand Prix (Lobby -> 3-2-1 Countdown -> GO!)
  useEffect(() => {
    if (!grandPrixRace) return undefined;
    const isHost = grandPrixRace.hostId === roomData.currentUser.userId;
    const amInRace = Boolean(
      grandPrixRace.racers[roomData.currentUser.userId]
    );

    if (grandPrixRace.status === "lobby") {
      const waitMs = Math.max(80, grandPrixRace.lobbyEndsAt - Date.now());
      const t = window.setTimeout(() => {
        const track = GRAND_PRIX_TRACKS[grandPrixRace.trackId];
        if (amInRace) {
          setPassengerOfUserId(null);
          setActiveCraftId(track.defaultCraftId);
          setIsDriving(true);
          commandApiRef.current?.teleportSelf(
            track.startGate.x,
            track.startGate.z,
            track.startGate.yaw,
            null,
            "city"
          );
          classroomAudio.play("quiz_tick");
          showToast("🚦 CHUẨN BỊ XUẤT PHÁT: 3... 2... 1...", 2800);
        }
        if (isHost) {
          const nextState: GrandPrixRaceState = {
            ...grandPrixRace,
            status: "countdown",
          };
          setGrandPrixRace(nextState);
          transportRef.current?.sendWorldUpgrade({
            type: "grand_prix",
            data: { kind: "sync_state", state: nextState },
          });
        }
      }, waitMs);
      return () => window.clearTimeout(t);
    }

    if (grandPrixRace.status === "countdown") {
      const waitMs = Math.max(80, grandPrixRace.raceStartsAt - Date.now());
      const t = window.setTimeout(() => {
        if (amInRace) {
          classroomAudio.play("turbo");
          commandApiRef.current?.activateNitroBoost(2400);
          showToast("🟢 XUẤT PHÁT!! Lướt qua các Vòm Cổng Hologram!", 3400);
        }
        if (isHost) {
          const nextState: GrandPrixRaceState = {
            ...grandPrixRace,
            status: "racing",
          };
          setGrandPrixRace(nextState);
          transportRef.current?.sendWorldUpgrade({
            type: "grand_prix",
            data: { kind: "sync_state", state: nextState },
          });
        }
      }, waitMs);
      return () => window.clearTimeout(t);
    }

    if (grandPrixRace.status === "finished" && isHost) {
      const t = window.setTimeout(() => {
        setGrandPrixRace(null);
        transportRef.current?.sendWorldUpgrade({
          type: "grand_prix",
          data: { kind: "sync_state", state: null },
        });
      }, 9000);
      return () => window.clearTimeout(t);
    }

    return undefined;
  }, [grandPrixRace, roomData.currentUser.userId, showToast]);

  // Đồng hồ Hẹn Giờ Giải Lao: cảnh báo còn 30s & tự động khóa Phòng 3D khi hết giờ (phía Giáo viên)
  useEffect(() => {
    if (!roomState.breakEndsAt) {
      breakWarned30sRef.current = false;
      return undefined;
    }
    const timer = window.setInterval(() => {
      const st = evaluateBreakTimerStatus(roomState.breakEndsAt, Date.now());
      if (st.isUrgentLast30s && !breakWarned30sRef.current) {
        breakWarned30sRef.current = true;
        classroomAudio.play("bell");
        showToast(
          "🔔 Còn 30 giây hết giờ giải lao Phòng 3D — chuẩn bị quay lại bài học nhé!",
          4200
        );
      }
      if (st.isExpired && isTeacher) {
        broadcastRoomState((p) => ({ ...p, breakEndsAt: null }));
        setRoomEnabledForStudents(false);
        transportRef.current?.sendRoomAccess(false);
        void setClassRoom3DEnabledAction(roomData.classId, false);
        classroomAudio.play("bell");
        showToast(
          "⏰ Đã hết giờ giải lao — Hệ thống tự động đóng Phòng 3D cho học sinh!",
          4500
        );
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [
    broadcastRoomState,
    isTeacher,
    roomData.classId,
    roomState.breakEndsAt,
    showToast,
  ]);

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

  const handleToggleRoom3DForStudents = useCallback(async () => {
    if (!isTeacher) return;
    const nextEnabled = !roomEnabledForStudents;
    setRoomEnabledForStudents(nextEnabled);
    transportRef.current?.sendRoomAccess(nextEnabled);
    classroomAudio.play(nextEnabled ? "bell" : "quiz_tick");
    showToast(
      nextEnabled
        ? "🟢 Đã mở lại Phòng 3D cho học sinh vào trải nghiệm!"
        : "🔴 Đã tắt Phòng 3D với học sinh (đã ẩn tab Phòng 3D & khóa truy cập)!",
      3600
    );
    const res = await setClassRoom3DEnabledAction(roomData.classId, nextEnabled);
    if (!res.ok) {
      setRoomEnabledForStudents(!nextEnabled);
      transportRef.current?.sendRoomAccess(!nextEnabled);
      showToast(res.error ?? "Không lưu được cài đặt Phòng 3D.");
    }
  }, [isTeacher, roomData.classId, roomEnabledForStudents, showToast]);

  useEffect(() => {
    if (!isTeacher) return;
    let cancelled = false;
    void listRoom3DFeedbacksAction(roomData.classId, false).then((res) => {
      if (!cancelled && res.ok) {
        setNewFeedbackCount(res.stats.newCount);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isTeacher, roomData.classId]);

  const isLockedForStudent =
    !isTeacher && (roomState.mode === "locked" || !roomEnabledForStudents);
  const inputBlocked =
    isLockedForStudent ||
    avatarStudioOpen ||
    whiteboardOpen ||
    vscodeOpen ||
    Boolean(activeDeskSeatId) ||
    Boolean(arcadeModal) ||
    pvpOpen ||
    soccer357Open ||
    fleetOpen ||
    Boolean(activeVenueHub) ||
    passportOpen ||
    expandedMapOpen ||
    Boolean(activeNpcId) ||
    Boolean(activeSeatActivityId) ||
    helpOpen ||
    feedbackOpen ||
    Boolean(activeExpoProject) ||
    Boolean(capturedPhotoUrl) ||
    fishingOpen ||
    anglerBackpackOpen ||
    Boolean(activeCatchingBug) ||
    bugDexOpen ||
    oscarCeremonyOpen ||
    Boolean(activePatchingRackId) ||
    oceanJournalOpen ||
    Boolean(streetFoodModal) ||
    Boolean(flycamVideoUrl) ||
    flycamRecordingCaption !== null;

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
      const curCraft = CITY_FLEET_BY_ID[activeCraftId];
      if (
        isDriving &&
        (curCraft?.domain === "sea" || curCraft?.domain === "submersible")
      ) {
        setIsDriving(false);
      }
      setIsDiving(false);
      setSeaScooterOn(false);
      const meta =
        CITY_DISTRICTS.find((d) => d.id === districtId) ?? CITY_DISTRICTS[0];
      const pt = getCityDistrictSpawnPoint(
        districtId,
        roomData.currentUser.userId
      );
      setActiveDistrict(districtId);
      commandApiRef.current?.teleportSelf(pt.x, pt.z, pt.yaw, null, "city");
      classroomAudio.play("step");
      showToast(`🧭 Đã đến: ${meta.emoji} ${meta.label}`, 2200);
    },
    [
      activeCraftId,
      canSwitchZones,
      isDriving,
      roomData.currentUser.userId,
      selectedZone,
      showToast,
    ]
  );

  const handleEmitMove = useCallback(
    (pkt: MovePacket) => transportRef.current?.sendMove(pkt),
    []
  );
  const handleEmitBall = useCallback(
    (ball: SoccerBallState) => transportRef.current?.sendBallState(ball),
    []
  );
  const handleEmitSpark = useCallback(
    (spark: SparkProjectile) => transportRef.current?.sendSpark(spark),
    []
  );
  const handleSparkHitPlayer = useCallback(
    (attacker: string) =>
      showToast(`✨ Bạn vừa bị ${attacker} bắn tia pháo hoa Luma!`, 1800),
    [showToast]
  );
  const handleLaserHit = useCallback(
    () => showToast("⚡ Trúng tia Laser Boss! Bấm Space nhảy qua nhé!", 2000),
    [showToast]
  );
  const handleTurboActivated = useCallback(
    () => showToast("🚀 SÀN TĂNG TỐC TURBO!", 1400),
    [showToast]
  );
  const handleOpenWhiteboard = useCallback(() => setWhiteboardOpen(true), []);
  const handleOpenDeskIde = useCallback(
    (seatId: string) => openDeskStation(seatId),
    [openDeskStation]
  );
  const handleTakeBoba = useCallback(() => {
    equipFreshDrinkProp("boba_cup");
    showToast("🧋 Đã cầm ly trà sữa mát lạnh trên tay!");
  }, [equipFreshDrinkProp, showToast]);
  const handleSelectArcadeMachine = useCallback(
    (mId: ArcadeMachineId) =>
      openArcadeMachine(mId, ARCADE_MACHINE_BY_ID[mId].seatId),
    [openArcadeMachine]
  );
  const handleOpenHallOfFame = useCallback(
    () => openArcadeMachine("turbo_racer", undefined, true),
    [openArcadeMachine]
  );
  const handleSwimmingStarted = useCallback(
    () => advanceCityQuest("outdoor_sport"),
    [advanceCityQuest]
  );
  const handleCityEntitiesTick = useCallback(
    ({
      shuttles,
      npcs,
    }: {
      shuttles: CityShuttleState[];
      npcs: { id: string; x: number; z: number }[];
    }) => {
      setLiveShuttles(shuttles);
      setLiveNpcs(npcs);
    },
    []
  );
  const handleCodeFreezeCaught = useCallback(
    () =>
      showToast("🔴 Bạn vừa nhúc nhích lúc Đèn Đỏ — về lại vạch xuất phát!"),
    [showToast]
  );
  const handleCodeFreezeFinish = useCallback(
    () => showToast("🏆 Tuyệt vời! Em đã về đích Đèn Đỏ – Đèn Xanh!"),
    [showToast]
  );
  const handleGoalScored = useCallback(
    (kicker: string) => {
      advanceCityQuest("outdoor_sport");
      showToast(`⚽ VÀO RỒI!! Cú sút siêu phẩm của ${kicker}!`, 3500);
    },
    [advanceCityQuest, showToast]
  );
  const handleSceneReady = useCallback(() => setSceneReady(true), []);
  const handleSelectPlayer = useCallback(
    (uid: string) => {
      if (uid === roomData.currentUser.userId) return;
      setFocusUserId(uid);
      window.setTimeout(() => setFocusUserId(null), 3500);
    },
    [roomData.currentUser.userId]
  );

  // --- Handlers cho 12 nâng cấp Thế giới mở & Sư phạm ---
  const handleHopOffPassenger = useCallback(() => {
    setPassengerOfUserId(null);
    setPassengerSeatIndex(0);
  }, []);

  const handleCatchFlyingProp = useCallback(
    (
      propId: string,
      kind: GrabbablePropKind,
      throwerId: string,
      throwerName: string
    ) => {
      catchComboRef.current += 1;
      const combo = catchComboRef.current;
      const self = selfPlayerRef.current;
      updateGrabbables((prev) =>
        prev.map((p) =>
          p.id === propId
            ? { ...p, heldByUserId: self.userId, vx: 0, vy: 0, vz: 0 }
            : p
        )
      );
      setHeldPropId(propId);
      classroomAudio.play("gem_pickup");
      const meta = GRABBABLE_PROP_META[kind];
      showToast(
        `🧤 BẮT DÍNH ${meta.emoji} ${meta.label} từ ${throwerName}! (Combo Catch x${combo} · +10 Xu)`,
        3200
      );
      setPassport((p) => ({ ...p, coins: p.coins + 10, xp: p.xp + 12 }));
      transportRef.current?.sendWorldUpgrade({
        type: "prop_catch",
        data: {
          propId,
          kind,
          catcherId: self.userId,
          catcherName: self.fullName,
          throwerId,
          throwerName,
          comboCount: combo,
          ts: Date.now(),
        },
      });
    },
    [showToast, updateGrabbables]
  );

  const handleStreetBasketballScored = useCallback(
    (hoopId: string, distanceMeters: number) => {
      const pts: 2 | 3 = distanceMeters >= 7.5 ? 3 : 2;
      classroomAudio.play("goal");
      triggerEmote("fireworks");
      setPassport((p) => ({
        ...p,
        coins: p.coins + pts * 10,
        xp: p.xp + pts * 12,
      }));
      const msg = `🏀 ÚP RỔ 3D NGOÀI SÂN! Cự ly ${distanceMeters.toFixed(1)}m (+${pts} điểm · +${pts * 10} Xu)!`;
      sendSpeech(msg, true);
      showToast(msg, 3800);
      transportRef.current?.sendWorldUpgrade({
        type: "hoop_score",
        data: {
          scorerId: roomData.currentUser.userId,
          scorerName: roomData.currentUser.fullName,
          distanceMeters,
          points: pts,
          hoopId,
          ts: Date.now(),
        },
      });
    },
    [
      roomData.currentUser.fullName,
      roomData.currentUser.userId,
      sendSpeech,
      showToast,
      triggerEmote,
    ]
  );

  const handleGrandPrixFramePos = useCallback(
    (px: number, pz: number) => {
      const cur = grandPrixRaceRef.current;
      if (!cur || cur.status !== "racing") return;
      const myId = roomData.currentUser.userId;
      const myName = roomData.currentUser.fullName;
      const res = advanceGrandPrixCheckpoint(
        cur,
        myId,
        myName,
        { x: px, z: pz },
        Date.now()
      );
      if (!res.hitCheckpoint) return;

      grandPrixRaceRef.current = res.updatedRace;
      setGrandPrixRace(res.updatedRace);
      const myProg = res.updatedRace.racers[myId];

      if (res.gotBoost) {
        commandApiRef.current?.activateNitroBoost(3200);
        showToast("⚡ HỘP CODE BOOST O(1): Bứt tốc Nitro 3.2 giây!", 2000);
      } else {
        classroomAudio.play("gem_pickup");
      }

      if (res.justFinished && myProg.elapsedMs !== null) {
        classroomAudio.play("fireworks");
        triggerEmote("fireworks");
        setPassport((p) => ({ ...p, coins: p.coins + 45, xp: p.xp + 60 }));
        handleReportLiveScore(
          `gp:${cur.trackId}`,
          GRAND_PRIX_TRACKS[cur.trackId].name,
          GRAND_PRIX_TRACKS[cur.trackId].emoji,
          Math.max(100, Math.round(180_000 - myProg.elapsedMs / 10))
        );
        showToast(
          `🏆 VỀ ĐÍCH GRAND PRIX! Thời gian: ${formatRaceTimeMs(myProg.elapsedMs)} (+45 Xu)!`,
          4800
        );
      }

      transportRef.current?.sendWorldUpgrade({
        type: "grand_prix",
        data: {
          kind: "checkpoint_hit",
          raceId: cur.raceId,
          userId: myId,
          fullName: myName,
          lap: myProg.lap,
          nextCheckpointIndex: myProg.nextCheckpointIndex,
          finishedAtMs: myProg.finishedAtMs,
          elapsedMs: myProg.elapsedMs,
        },
      });
    },
    [
      handleReportLiveScore,
      roomData.currentUser.fullName,
      roomData.currentUser.userId,
      showToast,
      triggerEmote,
    ]
  );

  const handleLaunchDroneShow = useCallback(
    (code: string) => {
      const parsed = parseCodedDroneFlightPlan(code);
      if (!parsed.hasDroneCommands) {
        showToast(
          "💡 Hãy mở file drone_3d.py có lệnh drone.takeoff() / drone.forward() để phóng Drone 3D nhé!",
          3600
        );
        return;
      }
      const self = selfPlayerRef.current;
      const show: CodedDroneShow = {
        ownerId: self.userId,
        ownerName: self.fullName,
        originX: self.x,
        originZ: self.z,
        trailColor: parsed.trailColor,
        bannerText: parsed.bannerText,
        waypoints: parsed.waypoints,
        petDance: parsed.petDance,
        startedAt: Date.now(),
      };
      setDroneShows((prev) => [
        ...prev.filter((s) => s.ownerId !== self.userId).slice(-7),
        show,
      ]);
      setVscodeOpen(false);
      if (parsed.petDance) triggerEmote("dance");
      classroomAudio.play("fireworks");
      setPassport((p) => ({ ...p, coins: p.coins + 20, xp: p.xp + 30 }));
      sendSpeech(
        `🚁 Em vừa lập trình Python điều khiển Drone 3D (${parsed.commandCount} lệnh) bay trên bầu trời!`,
        true
      );
      showToast(
        "🚁 Drone Python 3D đã cất cánh ngoài bầu trời Thành phố — cả lớp đang cùng nhìn thấy!",
        4500
      );
      transportRef.current?.sendWorldUpgrade({
        type: "drone_show",
        data: {
          ownerId: show.ownerId,
          ownerName: show.ownerName,
          originX: show.originX,
          originZ: show.originZ,
          trailColor: show.trailColor,
          bannerText: show.bannerText,
          waypoints: show.waypoints,
          startedAt: show.startedAt,
        },
      });
    },
    [sendSpeech, showToast, triggerEmote]
  );

  const handleVoteOscar = useCallback(
    (projectId: string, category: ExpoOscarCategory) => {
      const voterId = roomData.currentUser.userId;
      setOscarVotes((prev) =>
        applyExpoOscarVote(prev, voterId, projectId, category)
      );
      classroomAudio.play("gem_pickup");
      transportRef.current?.sendWorldUpgrade({
        type: "expo_vote",
        data: {
          voterId,
          voterName: roomData.currentUser.fullName,
          projectId,
          category,
        },
      });
    },
    [roomData.currentUser.fullName, roomData.currentUser.userId]
  );

  const handleSolvedBugMonster = useCallback(
    (bug: CityBugMonster) => {
      setActiveCatchingBug(null);
      const myName = roomData.currentUser.fullName;
      setBugHunt((prev) =>
        prev
          ? {
              ...prev,
              bugs: prev.bugs.map((b) =>
                b.id === bug.id ? { ...b, caughtByName: myName } : b
              ),
            }
          : null
      );
      setUnlockedBugSpecies((prev) => {
        if (prev.includes(bug.species)) return prev;
        const next = [...prev, bug.species];
        try {
          window.localStorage.setItem(
            `codeluma_bugdex_${roomData.classId}`,
            JSON.stringify(next)
          );
        } catch {
          // ignore
        }
        return next;
      });
      setPassport((p) => ({ ...p, coins: p.coins + 25, xp: p.xp + 35 }));
      classroomAudio.play("quiz_win");
      triggerEmote("done");
      sendSpeech(`🐛 Đã Fix gọn & thu phục ${bug.name} vào Sổ BugDex!`, true);
      showToast(
        `🏆 Đã thu phục ${bug.name} vào Sổ BugDex (+25 Xu · +35 XP)!`,
        3800
      );
      transportRef.current?.sendWorldUpgrade({
        type: "bug_caught",
        data: { bugId: bug.id, catcherName: myName },
      });
    },
    [
      roomData.classId,
      roomData.currentUser.fullName,
      sendSpeech,
      showToast,
      triggerEmote,
    ]
  );

  const handleCaughtSeaCreature = useCallback(
    (creature: CodingSeaCreature) => {
      setCaughtFishIds((prev) => {
        if (prev.includes(creature.id)) return prev;
        const next = [...prev, creature.id];
        try {
          window.localStorage.setItem(
            `codeluma_fishing_${roomData.classId}`,
            JSON.stringify(next)
          );
        } catch {
          // ignore
        }
        return next;
      });
      setPassport((p) => ({
        ...p,
        coins: p.coins + creature.coins,
        xp: p.xp + creature.coins,
      }));
      if (creature.rarity === "SSR" || creature.rarity === "UR") {
        const msg = `🎣 Vừa câu được hàng hiếm [${creature.rarity}] ${creature.emoji} ${creature.name} (${creature.weightKg})!`;
        sendSpeech(msg, true);
        triggerEmote("fireworks");
      }
    },
    [roomData.classId, sendSpeech, triggerEmote]
  );

  const handleTriggerJamNote = useCallback(
    (instrument: JamInstrumentId, noteIndex: number) => {
      playQuantizedJamNote(instrument, noteIndex, muted);
      setJamPulses((prev) => ({ ...prev, [instrument]: Date.now() }));
      transportRef.current?.sendWorldUpgrade({
        type: "jam_note",
        data: {
          userId: roomData.currentUser.userId,
          fullName: roomData.currentUser.fullName,
          instrument,
          noteIndex,
          ts: Date.now(),
        },
      });
    },
    [muted, roomData.currentUser.fullName, roomData.currentUser.userId]
  );

  const handleGlassBridgeStepLocal = useCallback(
    (rowIndex: number, side: "left" | "right", reachedGoal: boolean) => {
      const evt = {
        rowIndex,
        side,
        userId: roomData.currentUser.userId,
        fullName: roomData.currentUser.fullName,
        reachedGoal,
      };
      if (reachedGoal) {
        showToast("🏆 ĐỈNH CAO! Bạn đã vượt qua Cầu Kính Thuật Toán!", 4200);
      }
      setRoomState((prev) =>
        prev.activeGame?.kind === "glass_bridge"
          ? { ...prev, activeGame: applyGlassBridgeEvent(prev.activeGame, evt) }
          : prev
      );
      transportRef.current?.sendWorldUpgrade({
        type: "glass_step",
        data: evt,
      });
    },
    [roomData.currentUser.fullName, roomData.currentUser.userId, showToast]
  );

  const handleServerSparkCoolLocal = useCallback(
    (rackId: string) => {
      const evt = {
        rackId,
        userId: roomData.currentUser.userId,
        fullName: roomData.currentUser.fullName,
        coolOnly: true,
      };
      setRoomState((prev) =>
        prev.activeGame?.kind === "server_rescue"
          ? {
              ...prev,
              activeGame: applyServerRackPatch(
                prev.activeGame,
                rackId,
                evt.userId,
                evt.fullName,
                true
              ),
            }
          : prev
      );
      transportRef.current?.sendWorldUpgrade({
        type: "server_patch",
        data: evt,
      });
      showToast("❄️ Đã bắn tia Luma hạ bớt nhiệt Tủ Server — tiến lại bấm [E] để vá Bug!", 2000);
    },
    [roomData.currentUser.fullName, roomData.currentUser.userId, showToast]
  );

  const handleServerPatchedLocal = useCallback(
    (rackId: string) => {
      setActivePatchingRackId(null);
      const myId = roomData.currentUser.userId;
      const myName = roomData.currentUser.fullName;
      classroomAudio.play("quiz_win");
      setRoomState((prev) => {
        if (prev.activeGame?.kind !== "server_rescue") return prev;
        const next = applyServerRackPatch(
          prev.activeGame,
          rackId,
          myId,
          myName,
          false
        );
        if (next.status === "victory") {
          classroomAudio.play("fireworks");
          showToast("🏆 CHIẾN THẮNG! Cả lớp đã giải cứu Trạm Server!", 4600);
        } else {
          showToast(
            `🛠️ Đã vá xong Tủ Server (${next.patchedCount}/${next.targetPatches})!`,
            2400
          );
        }
        return {
          ...prev,
          fireworksAt:
            next.status === "victory" ? Date.now() : prev.fireworksAt,
          activeGame: next,
        };
      });
      transportRef.current?.sendWorldUpgrade({
        type: "server_patch",
        data: { rackId, userId: myId, fullName: myName },
      });
    },
    [roomData.currentUser.fullName, roomData.currentUser.userId, showToast]
  );

  const handleStartGlassBridge = () => {
    const state = createGlassBridgeState(roomData.trackKey, Date.now());
    classroomAudio.play("bell");
    showToast(
      "🌉 CẦU KÍNH THUẬT TOÁN 6 BẬC! Chọn đúng tấm kính chứa đáp án đúng để tới Đích Vàng!",
      4500
    );
    broadcastRoomState((prev) => ({
      ...prev,
      mode: "free",
      randomGroups: null,
      activeGame: state,
    }));
  };

  const handleStartServerRescue = () => {
    const state = createServerRescueState(
      Math.max(2, onlinePlayers.length),
      Date.now()
    );
    classroomAudio.play("bell");
    showToast(
      "🛠️ GIẢI CỨU TRẠM SERVER! Chạy tới các tủ Server đỏ lửa nhấn [E] để vá Bug trước khi quá nhiệt!",
      4500
    );
    broadcastRoomState((prev) => ({
      ...prev,
      mode: "free",
      randomGroups: null,
      activeGame: state,
    }));
  };

  const handleSpawnLessonBugs = async () => {
    setIsSpawningBugs(true);
    const res = await generateClassroomBugHuntAction(roomData.classId);
    setIsSpawningBugs(false);
    setBugHunt(res.hunt);
    classroomAudio.play("bell");
    transportRef.current?.sendWorldUpgrade({
      type: "bug_hunt_sync",
      data: res.hunt,
    });
    showToast(
      res.notice ??
        `🐛 Đã thả 10 Quái Vật Bug "${res.hunt.sessionTitle}" ra khắp 12 khu phố!`,
      4800
    );
  };

  const handleSetWeather = useCallback(
    (weather: WeatherKind) => {
      const meta = WEATHER_OPTIONS.find((w) => w.id === weather);
      if (isTeacher) {
        broadcastRoomState((p) => ({
          ...p,
          weather,
          timeOfDay: weather === "meteor_shower" ? "studio_night" : p.timeOfDay,
        }));
      } else {
        setRoomState((p) => ({
          ...p,
          weather,
          timeOfDay: weather === "meteor_shower" ? "studio_night" : p.timeOfDay,
        }));
      }
      if (meta) {
        showToast(`${meta.emoji} Thời tiết: ${meta.label} — ${meta.desc}`, 2800);
      }
    },
    [broadcastRoomState, isTeacher, showToast]
  );

  const handleSetBreakTimerMinutes = useCallback(
    async (minutes: number | null) => {
      if (!isTeacher) return;
      if (minutes === null) {
        broadcastRoomState((p) => ({ ...p, breakEndsAt: null }));
        showToast("⏱️ Đã hủy đồng hồ hẹn giờ giải lao.");
        return;
      }
      breakWarned30sRef.current = false;
      const endsAt = Date.now() + minutes * 60_000;
      broadcastRoomState((p) => ({ ...p, mode: "free", breakEndsAt: endsAt }));
      if (!roomEnabledForStudents) {
        setRoomEnabledForStudents(true);
        transportRef.current?.sendRoomAccess(true);
        await setClassRoom3DEnabledAction(roomData.classId, true);
      }
      classroomAudio.play("bell");
      showToast(
        `☕ Đã mở Phòng 3D giải lao ${minutes} phút — Hết giờ hệ thống sẽ tự động khóa lại!`,
        4500
      );
    },
    [
      broadcastRoomState,
      isTeacher,
      roomData.classId,
      roomEnabledForStudents,
      showToast,
    ]
  );

  const handleStartFlycamTour = useCallback(() => {
    if (flycamRecordingCaption !== null) return;
    setFlycamVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setFlycamProgressPct(0);
    setFlycamRecordingCaption("🎥 Đang khởi động đường bay Drone Flycam 360°...");
    classroomAudio.play("turbo");
    commandApiRef.current?.startFlycamTour({
      onProgress: (pct, caption) => {
        setFlycamProgressPct(pct);
        setFlycamRecordingCaption(caption);
      },
      onFinished: (videoUrl) => {
        setFlycamRecordingCaption(null);
        classroomAudio.play("fireworks");
        if (videoUrl) {
          setFlycamVideoUrl(videoUrl);
        } else {
          showToast(
            "🎥 Đã hoàn tất chuyến bay Flycam toàn cảnh Thành phố! (Trình duyệt hiện tại không hỗ trợ xuất WebM)",
            4200
          );
        }
      },
    });
  }, [flycamRecordingCaption, showToast]);

  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-slate-950 select-none">
      {/* 3D CANVAS TOÀN MÀN HÌNH (>90% KHÔNG GIAN THOÁNG ĐẸP) */}
      <div className="relative h-full w-full">
        <ClassroomCanvas
          roomData={roomData}
          zone={effectiveZone}
          layout={layout}
          roomState={roomState}
          graphicsQuality={graphicsQuality}
          tvMode={tvMode}
          expandedMapOpen={expandedMapOpen}
          isDriving={isDriving}
          isDiving={isDiving}
          seaScooterOn={seaScooterOn}
          vehicleId={activeCraftId}
          openDoors={openDoors}
          collectedCrystals={passport.collectedCrystals}
          grabbableProps={grabbableProps}
          grabbablesRef={grabbablesRef}
          propThrowersRef={propThrowersRef}
          heldPropKind={heldPropKind}
          fishingRodTier={
            angler.rodEquippedInHand
              ? (FISHING_ROD_BY_ID[angler.equippedRodId]?.tier ?? 1)
              : null
          }
          activeFishingCast={
            liveFishingSession && liveFishingSession.phase !== "caught"
              ? {
                  phase: liveFishingSession.phase,
                  bobberX: liveFishingSession.bobberX,
                  bobberY: liveFishingSession.bobberY,
                  bobberZ: liveFishingSession.bobberZ,
                  rodAccentHex:
                    FISHING_ROD_BY_ID[angler.equippedRodId]?.accentHex ??
                    "#38BDF8",
                }
              : null
          }
          onOpenHarborTackleShop={() =>
            handleOpenAnglerBackpack(
              angler.fishBasket.length > 0 ? "basket" : "rod_shop"
            )
          }
          passengerOfUserId={passengerOfUserId}
          passengerSeatIndex={passengerSeatIndex}
          petEvolutionTier={petEvolutionTier}
          hasStarlightWish={hasStarlightWish}
          grandPrixRace={grandPrixRace}
          droneShows={droneShows}
          bugHunt={bugHunt}
          claimedIslandIds={claimedIslandIds}
          visitedArchipelagoIds={visitedArchipelagoIds}
          collectedRelicIds={collectedRelicIds}
          scannedMegafaunaIds={scannedMegafaunaIds}
          jamPulses={jamPulses}
          throwAimMode={throwAimMode}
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
          onEmitMove={handleEmitMove}
          onEmitBall={handleEmitBall}
          onEmitSpark={handleEmitSpark}
          onBossHit={handleBossHitLocal}
          onClaimGem={handleClaimGemLocal}
          onLavaEliminated={handleLavaEliminatedLocal}
          onTurfPaint={handleTurfPaintLocal}
          onFlagAction={handleFlagActionLocal}
          onSparkHitPlayer={handleSparkHitPlayer}
          onLaserHit={handleLaserHit}
          onTurboActivated={handleTurboActivated}
          onNearestInteractable={setNearestHint}
          onOpenProject={setActiveExpoProjectId}
          onOpenWhiteboard={handleOpenWhiteboard}
          onOpenDeskIde={handleOpenDeskIde}
          onVendingDrink={handleVendingDrink}
          onBookshelfTip={handleBookshelfTip}
          onToggleJukebox={handleToggleJukebox}
          onTakeBoba={handleTakeBoba}
          onLibraryKiosk={handleLibraryKiosk}
          onAiCore={handleAiCore}
          onCoffeeBar={handleCoffeeBar}
          onPopcornStand={handlePopcornStand}
          onKoiPond={handleKoiPond}
          onSelectArcadeMachine={handleSelectArcadeMachine}
          onOpenHallOfFame={handleOpenHallOfFame}
          onFountainWish={handleFountainWish}
          onIceCreamCart={handleIceCreamCart}
          onPoolBar={handlePoolBar}
          onOpenSoccerBoard={handleOpenSoccerBoard}
          onToggleDoor={handleToggleDoor}
          onTalkNpc={handleTalkNpc}
          onTakeBusStop={handleTakeBusStop}
          onBoardShuttle={handleBoardShuttle}
          onGrabProp={handleGrabProp}
          onFinishMouseDragProp={handleFinishMouseDragProp}
          onThrowHeldPropToPoint={handleThrowHeldPropToPoint}
          onOpenVenueHub={handleOpenVenueHub}
          onBoardCraft={handleBoardCraft}
          onDiscoverSeaBuoy={handleDiscoverSeaBuoy}
          onCollectCrystal={handleCollectCrystal}
          onSwimmingStarted={handleSwimmingStarted}
          onCityEntitiesTick={handleCityEntitiesTick}
          onCodeFreezeCaught={handleCodeFreezeCaught}
          onCodeFreezeFinish={handleCodeFreezeFinish}
          onGoalScored={handleGoalScored}
          onPlayerPositionsTick={setOnlinePlayers}
          onSceneReady={handleSceneReady}
          onSelectPlayer={handleSelectPlayer}
          onHopOffPassenger={handleHopOffPassenger}
          onCatchFlyingProp={handleCatchFlyingProp}
          onStreetBasketballScored={handleStreetBasketballScored}
          onGrandPrixGateInteract={handleGrandPrixGateInteract}
          onGrandPrixFramePos={handleGrandPrixFramePos}
          onCatchBugMonster={setActiveCatchingBug}
          onOpenFishing={handleOpenFishingDefault}
          onClaimSecretIsland={handleClaimSecretIsland}
          onSelectJamInstrument={handleSelectJamInstrument}
          onGlassBridgeStep={handleGlassBridgeStepLocal}
          onServerSparkCool={handleServerSparkCoolLocal}
          onOceanDiveStatusTick={handleOceanDiveStatusTick}
          onAutoExitDiveToLand={handleAutoExitDiveToLand}
          onCollectUnderwaterRelic={handleCollectUnderwaterRelic}
          onScanUnderwaterMegafauna={handleScanUnderwaterMegafauna}
          onVisitVietnamArchipelago={handleVisitVietnamArchipelago}
          onOpenFoodStallMenu={handleOpenFoodStallMenu}
          onOpenRoamingVendorMenu={handleOpenRoamingVendorMenu}
          onOpenElevator={handleOpenElevator}
          onOpenIndoorStore={handleOpenIndoorStore}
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
            <span className="hidden rounded-full bg-teal-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-teal-200 sm:inline">
              {effectiveZone === "city"
                ? (() => {
                    const me =
                      onlinePlayers.find(
                        (p) => p.userId === roomData.currentUser.userId
                      ) ?? selfPlayerRef.current;
                    const area = detectCurrentNamedStreetOrArea(
                      me.x,
                      me.z,
                      ZONE_BOUNDS.city,
                      me.y
                    );
                    return `${area.emoji} ${area.label}`;
                  })()
                : ZONE_META[effectiveZone].short}
            </span>
            {effectiveZone === "city" && (
              <button
                type="button"
                onClick={() => setExpandedMapOpen(true)}
                title="Mở Bản đồ Toàn cảnh Thành phố (Phím M)"
                className="flex items-center gap-1 rounded-full bg-teal-500/25 px-2 py-1 text-[11px] font-semibold text-teal-100 transition-colors hover:bg-teal-500/40"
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

          {/* 🗺️ BẢN ĐỒ RADAR THÀNH PHỐ TRỰC TIẾP — Click thẳng vào bản đồ để MỞ RỘNG TOÀN MÀN HÌNH! */}
          {effectiveZone === "city" && showMinimap && (
            <div className="pointer-events-auto flex flex-col items-start gap-1.5">
              <div
                role="button"
                tabIndex={0}
                title="Bấm vào bản đồ để mở rộng toàn cảnh Thành phố (Phím M)"
                onClick={() => setExpandedMapOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setExpandedMapOpen(true);
                  }
                }}
                className="group relative hidden h-[132px] w-[178px] cursor-pointer overflow-hidden rounded-2xl border border-white/15 bg-slate-950/82 shadow-2xl backdrop-blur-md transition hover:border-cyan-300/70 hover:ring-2 hover:ring-cyan-400/25 sm:block"
              >
                <div className="absolute inset-x-0 top-1/2 h-2.5 -translate-y-1/2 bg-slate-700/80" />
                <div className="absolute top-0 bottom-1/2 left-1/2 w-2.5 -translate-x-1/2 bg-slate-700/80" />
                <div className="absolute top-1/2 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-300/60 bg-cyan-500/30" />

                {[
                  { id: "coastal_food_promenade" as CityDistrictId, emoji: "🥐", left: "30%", top: "9%" },
                  { id: "highrise_tower" as CityDistrictId, emoji: "🏙️", left: "20%", top: "20%" },
                  { id: "carnival_park" as CityDistrictId, emoji: "🎡", left: "50%", top: "20%" },
                  { id: "shopping_mall" as CityDistrictId, emoji: "🏬", left: "78%", top: "20%" },
                  { id: "street_vendor_lane" as CityDistrictId, emoji: "🚲", left: "9%", top: "55%" },
                  { id: "sports_complex" as CityDistrictId, emoji: "🏀", left: "22%", top: "48%" },
                  { id: "academy" as CityDistrictId, emoji: "🏫", left: "37%", top: "36%" },
                  { id: "arcade_downtown" as CityDistrictId, emoji: "🕹️", left: "60%", top: "36%" },
                  { id: "expo_stage" as CityDistrictId, emoji: "🚀", left: "72%", top: "36%" },
                  { id: "skate_kart_park" as CityDistrictId, emoji: "🏎️", left: "80%", top: "44%" },
                  { id: "sakura_book_alley" as CityDistrictId, emoji: "🏮", left: "91%", top: "42%" },
                  { id: "central_park" as CityDistrictId, emoji: "🌳", left: "36%", top: "64%" },
                  { id: "soccer_stadium" as CityDistrictId, emoji: "⚽", left: "50%", top: "65%" },
                  { id: "beach_pool" as CityDistrictId, emoji: "🏊", left: "66%", top: "64%" },
                  { id: "observatory_hill" as CityDistrictId, emoji: "🔭", left: "26%", top: "80%" },
                  { id: "food_street" as CityDistrictId, emoji: "🍜", left: "66%", top: "88%" },
                  { id: "marina_market" as CityDistrictId, emoji: "⚓", left: "82%", top: "86%" },
                ].map((pin) => (
                  <span
                    key={pin.id}
                    style={{ left: pin.left, top: pin.top }}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-md bg-slate-900/80 px-1 py-0.5 text-[10px] leading-none"
                  >
                    {pin.emoji}
                  </span>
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

                {/* Nhãn Phóng to bản đồ khi rê chuột + Nút thu gọn nhỏ góc phải */}
                <span className="pointer-events-none absolute right-1.5 bottom-1.5 flex items-center gap-1 rounded-md bg-slate-950/85 px-1.5 py-0.5 text-[9px] font-bold text-cyan-200 opacity-85 transition group-hover:bg-cyan-500 group-hover:text-slate-950 group-hover:opacity-100">
                  <Maximize2 className="size-2.5" />
                  Mở rộng [M]
                </span>
                <button
                  type="button"
                  title="Thu gọn Radar góc"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowMinimap(false);
                  }}
                  className="absolute top-1 right-1 rounded-full bg-slate-950/75 p-0.5 text-slate-400 opacity-0 transition group-hover:opacity-100 hover:text-white"
                >
                  <X className="size-2.5" />
                </button>
              </div>

              {/* Thanh xoay nhanh 4 góc Isometric 90° (Bắc · Đông · Nam · Tây) kiểu Play Together — 0 lag chuột! */}
              <div className="hidden items-center gap-0.5 rounded-full border border-white/12 bg-slate-950/75 p-0.5 text-[10px] text-slate-200 shadow backdrop-blur-md sm:flex">
                <button
                  type="button"
                  onClick={() => handleRotateCamera90(-1)}
                  title="Xoay góc nhìn sang trái 90° (Phím [)"
                  className="flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold text-slate-200 transition hover:bg-white/12 hover:text-white"
                >
                  <RotateCcw className="size-2.5 text-teal-300" />
                  <span>90°</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetCameraView}
                  title="Đặt lại góc chuẩn Hướng Bắc 0° (hoặc nháy đúp chuột phải, cuộn chuột để Zoom)"
                  className="rounded-full bg-teal-600/85 px-2.5 py-0.5 font-bold text-white transition hover:bg-teal-500"
                >
                  🧭{" "}
                  {(["Bắc 0°", "Đông 90°", "Nam 180°", "Tây 270°"] as const)[
                    cameraAngleIdx
                  ]}
                </button>
                <button
                  type="button"
                  onClick={() => handleRotateCamera90(1)}
                  title="Xoay góc nhìn sang phải 90° (Phím C hoặc ])"
                  className="flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold text-slate-200 transition hover:bg-white/12 hover:text-white"
                >
                  <span>90°</span>
                  <RotateCw className="size-2.5 text-teal-300" />
                </button>
              </div>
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
              onClick={() => setFeedbackOpen(true)}
              title={
                isTeacher
                  ? "Xem danh sách góp ý & tổng hợp cải tiến Trò chơi 3D"
                  : "Gửi góp ý / ý tưởng mới / báo lỗi Trò chơi 3D cho Giáo viên"
              }
              className="gap-1.5 rounded-full border border-cyan-400/35 bg-slate-950/78 text-cyan-200 backdrop-blur-md hover:bg-slate-900 hover:text-white"
            >
              <Lightbulb className="size-3.5 text-amber-300" />
              <span className="hidden sm:inline">Góp ý</span>
              {isTeacher && newFeedbackCount > 0 && (
                <span className="rounded-full bg-amber-400 px-1.5 py-0.2 text-[10px] font-black text-slate-950">
                  {newFeedbackCount}
                </span>
              )}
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
                setGraphicsQuality((prev) => {
                  const next = nextGraphicsQuality(prev);
                  const meta = getGraphicsPresetConfig(next);
                  showToast(
                    `${meta.badgeEmoji} Đã chuyển Đồ họa 3D sang chế độ: ${meta.label}`,
                    2400
                  );
                  return next;
                });
              }}
              title="Đổi nhanh chất lượng Đồ họa 3D (Tiết kiệm → Cân bằng → Cao HD Cinema → Ultra Cinema)"
              className="gap-1 rounded-full border border-emerald-400/35 bg-slate-950/78 text-emerald-200 backdrop-blur-md hover:bg-slate-900 hover:text-white"
            >
              <span>{getGraphicsPresetConfig(graphicsQuality).badgeEmoji}</span>
              <span className="hidden md:inline">
                {getGraphicsPresetConfig(graphicsQuality).shortLabel}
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
                    onClick={() => handleRotateCamera90(1, true)}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 hover:bg-white/10"
                  >
                    <span className="flex items-center gap-2">
                      <Eye className="size-3.5 text-teal-300" />
                      Xoay góc 90° (C)
                    </span>
                    <span className="font-bold text-teal-200">
                      {
                        (["Bắc 0°", "Đông 90°", "Nam 180°", "Tây 270°"] as const)[
                          cameraAngleIdx
                        ]
                      }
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
                      const curIdx = WEATHER_OPTIONS.findIndex(
                        (w) => w.id === (roomState.weather ?? "clear")
                      );
                      const nextW =
                        WEATHER_OPTIONS[(curIdx + 1) % WEATHER_OPTIONS.length];
                      handleSetWeather(nextW.id);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 hover:bg-white/10"
                  >
                    <span className="flex items-center gap-2">
                      <span>🌦️</span>
                      Thời tiết động
                    </span>
                    <span className="font-bold text-pink-200">
                      {WEATHER_OPTIONS.find(
                        (w) => w.id === (roomState.weather ?? "clear")
                      )?.label ?? "Trời Quang"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setBugDexOpen(true);
                      setShowSettingsMenu(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 hover:bg-white/10"
                  >
                    <span className="flex items-center gap-2">
                      <span>🐛</span>
                      Sổ Bách Khoa BugDex
                    </span>
                    <span className="font-bold text-rose-300">
                      {unlockedBugSpecies.length}/10
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handleOpenAnglerBackpack("basket");
                      setShowSettingsMenu(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 hover:bg-white/10"
                  >
                    <span className="flex items-center gap-2">
                      <Anchor className="size-3.5 text-cyan-300" />
                      Túi cá & Shop 20 Cần câu
                    </span>
                    <span className="font-bold text-cyan-200">
                      {angler.discoveredSpeciesIds.length}/{REAL_WORLD_FISH_SPECIES.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOceanJournalOpen(true);
                      setShowSettingsMenu(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 hover:bg-white/10"
                  >
                    <span className="flex items-center gap-2">
                      <span>🇻🇳</span>
                      Biển Đảo & Sổ Đại Dương
                    </span>
                    <span className="font-bold text-sky-300">
                      {visitedArchipelagoIds.length +
                        collectedRelicIds.length +
                        scannedMegafaunaIds.length}
                      /
                      {VIETNAM_SEA_ARCHIPELAGOS.length +
                        UNDERWATER_RELICS.length +
                        UNDERWATER_MEGAFAUNA.length}
                    </span>
                  </button>

                  {myAvatar.pet !== "none" && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowSettingsMenu(false);
                        classroomAudio.play("gem_pickup");
                        triggerEmote("heart");
                        const meta = PET_EVOLUTION_META[petEvolutionTier];
                        sendSpeech(
                          `🐾 Đang thưởng Bánh Quy Byte cho Thú cưng (${meta.title})!`,
                          true
                        );
                        showToast(
                          `🐾 Thú cưng của bạn ở ${meta.title} — ${meta.desc}`,
                          4200
                        );
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 hover:bg-white/10"
                    >
                      <span className="flex items-center gap-2">
                        <span>🐾</span>
                        Cưng nựng Thú cưng
                      </span>
                      <span className="font-bold text-amber-300">
                        {PET_EVOLUTION_META[petEvolutionTier].badge}
                      </span>
                    </button>
                  )}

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
                room3DEnabledForStudents={roomEnabledForStudents}
                onToggleRoom3DForStudents={handleToggleRoom3DForStudents}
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
                  broadcastRoomState((p) => ({
                    ...p,
                    activeGame: null,
                    mode: p.mode === "locked" ? "free" : p.mode,
                    gatherPulseAt: Date.now(),
                  }));
                  showToast("🏫 Đã phát lệnh triệu hồi toàn bộ học viên về Tòa Học viện!");
                }}
                onGatherAndFocusDesk={() => {
                  classroomAudio.play("bell");
                  broadcastRoomState((p) => ({
                    ...p,
                    activeGame: null,
                    mode: "focus_code",
                    gatherPulseAt: Date.now(),
                  }));
                  showToast(
                    "💻 Đã triệu hồi cả lớp về Tòa Học viện & khóa ngồi vào ghế máy tính!"
                  );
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
                onStartGlassBridge={handleStartGlassBridge}
                onStartServerRescue={handleStartServerRescue}
                onToggleCodeFreezeLight={handleToggleCodeFreezeLight}
                onStopMiniGame={() =>
                  broadcastRoomState((p) => ({ ...p, activeGame: null }))
                }
                onStartPhotoBooth={handleStartPhotoBooth}
                onStartFlycamTour={handleStartFlycamTour}
                isRecordingFlycam={flycamRecordingCaption !== null}
                onSetWeather={handleSetWeather}
                onSetBreakTimerMinutes={handleSetBreakTimerMinutes}
                onSpawnLessonBugs={handleSpawnLessonBugs}
                isSpawningBugs={isSpawningBugs}
                onOpenOscarCeremony={() => setOscarCeremonyOpen(true)}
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
                <span>Mở Sân Bóng Đá</span>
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
                  ? "Đứng dậy"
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

          {/* Dải Dock đáy TỐI GIẢN CỰC GỌN: chỉ giữ Biểu cảm · Chat · Phương tiện [V]/[B] (di chuyển qua Bản đồ [M], đồ ăn mua trực tiếp tại cửa tiệm!) */}
          <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/82 px-2 py-1 text-xs text-white shadow-2xl backdrop-blur-md">
            {effectiveZone === "arena" && (
              <>
                <span className="flex items-center gap-1.5 rounded-full bg-rose-500/25 px-3 py-1 font-bold text-rose-200">
                  <Swords className="size-3.5" />
                  Đấu trường 3D
                </span>
                <div className="mx-0.5 h-4 w-px bg-white/15" />
              </>
            )}

            <button
              type="button"
              onClick={() => {
                setShowEmoteMenu((v) => !v);
                setShowChatMenu(false);
              }}
              title="Biểu cảm 1–9"
              className={`flex size-7 items-center justify-center rounded-full transition-colors ${
                showEmoteMenu
                  ? "bg-teal-600 text-white"
                  : "bg-white/10 text-amber-200 hover:bg-white/20"
              }`}
            >
              <Smile className="size-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setShowChatMenu((v) => !v);
                setShowEmoteMenu(false);
              }}
              title="Trò chuyện nhanh (Enter)"
              className={`flex size-7 items-center justify-center rounded-full transition-colors ${
                showChatMenu
                  ? "bg-teal-600 text-white"
                  : "bg-white/10 text-sky-200 hover:bg-white/20"
              }`}
            >
              <MessageCircle className="size-3.5" />
            </button>

            {effectiveZone === "city" && (
              <>
                <div className="mx-0.5 h-4 w-px bg-white/15" />
                <button
                  type="button"
                  disabled={Boolean(selfSeatedAt)}
                  onClick={handleToggleVehicleOrBoat}
                  title="Lên / Xuống phương tiện hoặc Cập bến lên bờ (Phím V)"
                  className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-bold transition-colors ${
                    isDriving && !selfSeatedAt
                      ? "bg-amber-500 text-slate-950 shadow"
                      : "bg-amber-500/20 text-amber-200 hover:bg-amber-500/35"
                  }`}
                >
                  {isDriving &&
                  !selfSeatedAt &&
                  isPositionAtSea(
                    selfPlayerRef.current.x,
                    selfPlayerRef.current.z,
                    ZONE_BOUNDS.city
                  ) ? (
                    <>
                      <Anchor className="size-3" />
                      <span>Lên bờ</span>
                    </>
                  ) : isDriving && !selfSeatedAt ? (
                    <span>{CITY_FLEET_BY_ID[activeCraftId].emoji}</span>
                  ) : (
                    <Car className="size-3.5" />
                  )}
                  <span className="font-mono text-[10px]">V</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFleetOpen(true)}
                  title="Chọn Phương Tiện (Phím B)"
                  className="flex items-center gap-1 rounded-full bg-cyan-500/25 px-2.5 py-1 font-bold text-cyan-100 transition-colors hover:bg-cyan-500/40"
                >
                  <span>{CITY_FLEET_BY_ID[activeCraftId].emoji}</span>
                  <span className="hidden sm:inline">Xe & Tàu</span>
                  <span className="font-mono text-[10px]">B</span>
                </button>

                <div className="mx-0.5 h-4 w-px bg-white/15" />
                <AnglerDockButtons
                  angler={angler}
                  onToggleRodInHand={handleToggleFishingRodKey1}
                  onOpenBackpack={() => handleOpenAnglerBackpack("my_rods")}
                />
              </>
            )}

            {/* Thanh điều khiển Đồ vật / Món ăn đang cầm trên tay (có nút Thưởng thức khi đang cầm đồ ăn/thức uống!) */}
            {heldPropMeta && (
              <>
                <div className="mx-0.5 h-4 w-px bg-white/15" />
                {[
                  "banh_mi",
                  "pho_bowl",
                  "skewer_bbq",
                  "grilled_corn",
                  "sugarcane_cup",
                  "burger_box",
                  "boba_cup",
                  "coffee_cup",
                  "coconut_drink",
                  "ice_cream",
                ].includes(heldPropMeta.kind) && (
                  <button
                    type="button"
                    onClick={handleConsumeHeldTreat}
                    title="Thưởng thức món đang cầm trên tay (+Tăng tốc năng lượng 8s!)"
                    className="flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 font-black text-slate-950 shadow hover:bg-amber-300"
                  >
                    <span>😋 Ăn ngon</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDropHeldProp}
                  title="Đặt đồ vật xuống trước mặt / lên bàn (Phím G)"
                  className="flex items-center gap-1 rounded-full bg-cyan-500/25 px-2.5 py-1 font-bold text-cyan-100 hover:bg-cyan-500/40"
                >
                  <Hand className="size-3" />
                  <span>{heldPropMeta.emoji} Đặt</span>
                  <span className="font-mono text-[10px]">G</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setThrowAimMode((v) => {
                      const next = !v;
                      if (next) {
                        showToast(
                          "🎯 Click chuột lên sân để ném (hoặc nhấn R)",
                          2200
                        );
                      }
                      return next;
                    });
                  }}
                  title="Click chọn điểm ném bằng chuột (hoặc giữ Shift+Click / Phím R)"
                  className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-bold transition ${
                    throwAimMode
                      ? "bg-rose-500 text-white ring-2 ring-rose-300"
                      : "bg-rose-500/25 text-rose-200 hover:bg-rose-500/40"
                  }`}
                >
                  <Target className="size-3" />
                  <span>{throwAimMode ? "Chấm điểm ném..." : "Ném"}</span>
                  <span className="font-mono text-[10px]">R</span>
                </button>
              </>
            )}

            {/* Nút Sân Bóng chỉ hiện gọn theo ngữ cảnh khi đứng gần Sân Vận Động 3-5-7 hoặc Đấu trường */}
            {((effectiveZone === "city" &&
              selfPlayerRef.current.z > 10.5 &&
              Math.abs(selfPlayerRef.current.x) < 18.5) ||
              effectiveZone === "arena") && (
              <>
                <div className="mx-0.5 h-4 w-px bg-white/15" />
                {effectiveZone === "city" && (
                  <button
                    type="button"
                    onClick={handleOpenSoccerBoard}
                    title="Mở Bảng Sân Bóng Đá & Luân lưu 11m"
                    className="flex items-center gap-1 rounded-full bg-emerald-500/25 px-2 py-1 font-bold text-emerald-200 hover:bg-emerald-500/40"
                  >
                    <span>⚽ Sân bóng</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => commandApiRef.current?.fireSpark()}
                  title="Sút mạnh / Bắn Tia Luma (Phím F)"
                  className="flex items-center gap-1 rounded-full bg-cyan-500/25 px-2 py-1 font-bold text-cyan-200 hover:bg-cyan-500/40"
                >
                  <Zap className="size-3" />
                  <span className="font-mono text-[10px]">F</span>
                </button>
              </>
            )}
          </div>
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
        oscarVotes={oscarVotes}
        onVoteOscar={handleVoteOscar}
        onOpenOscarCeremony={() => setOscarCeremonyOpen(true)}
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
        onLaunchDroneShow={handleLaunchDroneShow}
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

      {/* HUD Nổi cho Giờ Giải Lao, Đua F1/Ca Nô Grand Prix, Sân Khấu Ban Nhạc & Flycam */}
      <BreakTimerBanner
        breakEndsAt={roomState.breakEndsAt}
        isTeacher={isTeacher}
        onCancelBreak={() => void handleSetBreakTimerMinutes(null)}
      />

      {grandPrixRace && effectiveZone === "city" && (
        <div className="pointer-events-auto fixed top-14 right-3 z-20 w-64 rounded-2xl border border-amber-400/45 bg-slate-950/88 p-3 text-xs text-white shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between font-black text-amber-300">
            <span>
              {GRAND_PRIX_TRACKS[grandPrixRace.trackId].emoji}{" "}
              {GRAND_PRIX_TRACKS[grandPrixRace.trackId].name}
            </span>
            {grandPrixRace.hostId === roomData.currentUser.userId && (
              <button
                type="button"
                onClick={() => {
                  setGrandPrixRace(null);
                  transportRef.current?.sendWorldUpgrade({
                    type: "grand_prix",
                    data: { kind: "sync_state", state: null },
                  });
                }}
                className="text-[10px] text-slate-400 hover:text-white"
              >
                Đóng
              </button>
            )}
          </div>
          <div className="mt-1 text-[11px] text-cyan-200">
            {grandPrixRace.status === "lobby"
              ? `Đang chờ tay đua (${Object.keys(grandPrixRace.racers).length} bạn) — tới cổng bấm [E]!`
              : grandPrixRace.status === "countdown"
                ? "🚦 CHUẨN BỊ XUẤT PHÁT: 3 - 2 - 1..."
                : grandPrixRace.status === "racing"
                  ? "🟢 ĐANG ĐUA! Băng qua các Vòm Hologram!"
                  : "🏁 ĐÃ KẾT THÚC CHẶNG ĐUA!"}
          </div>
          <div className="mt-2 space-y-1">
            {Object.values(grandPrixRace.racers)
              .sort((a, b) => {
                if (a.elapsedMs !== null && b.elapsedMs !== null) {
                  return a.elapsedMs - b.elapsedMs;
                }
                if (a.elapsedMs !== null) return -1;
                if (b.elapsedMs !== null) return 1;
                return (
                  b.lap * 100 +
                  b.nextCheckpointIndex -
                  (a.lap * 100 + a.nextCheckpointIndex)
                );
              })
              .slice(0, 5)
              .map((r, idx) => (
                <div
                  key={r.userId}
                  className="flex items-center justify-between rounded-lg bg-white/8 px-2 py-1 text-[11px]"
                >
                  <span className="truncate font-bold">
                    #{idx + 1} {r.fullName}
                  </span>
                  <span className="font-mono text-amber-300">
                    {r.elapsedMs !== null
                      ? formatRaceTimeMs(r.elapsedMs)
                      : `V${r.lap}·CP${r.nextCheckpointIndex + 1}`}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}

      {!tvMode && effectiveZone === "city" && (
        <OceanDivingFloatingBar
          isAtSeaOrBeachWater={
            !isDriving &&
            isPlayerInOceanWater(
              selfPlayerRef.current.x,
              selfPlayerRef.current.z,
              ZONE_BOUNDS.city
            )
          }
          isDiving={isDiving}
          isInSubmarine={isDriving && activeCraftId === "nautilus_sub"}
          depthMeters={diveTelemetry.depthMeters}
          oxygenPct={diveTelemetry.oxygenPct}
          currentBiome={findNearestUnderwaterBiome(
            diveTelemetry.x,
            diveTelemetry.z
          )}
          seaScooterOn={seaScooterOn}
          journalCount={
            visitedArchipelagoIds.length +
            collectedRelicIds.length +
            scannedMegafaunaIds.length
          }
          journalTotal={
            VIETNAM_SEA_ARCHIPELAGOS.length +
            UNDERWATER_RELICS.length +
            UNDERWATER_MEGAFAUNA.length
          }
          onToggleDive={handleToggleOceanDive}
          onToggleSeaScooter={() => {
            setSeaScooterOn((prev) => {
              const next = !prev;
              classroomAudio.play("turbo");
              showToast(
                next
                  ? "🚀 Đã bật Động cơ đẩy tay Sea-Scooter — Lặn tốc độ cao!"
                  : "🤿 Đã tắt Sea-Scooter về tốc độ lặn tiêu chuẩn.",
                2200
              );
              return next;
            });
          }}
          onOpenJournal={() => setOceanJournalOpen(true)}
        />
      )}

      <OceanExplorerJournalDialog
        open={oceanJournalOpen}
        visitedArchipelagoIds={visitedArchipelagoIds}
        collectedRelicIds={collectedRelicIds}
        scannedMegafaunaIds={scannedMegafaunaIds}
        onClose={() => setOceanJournalOpen(false)}
      />

      <BuildingElevatorDialog
        elevator={activeElevator}
        currentPlayerY={selfPlayerRef.current.y}
        onClose={() => setActiveElevator(null)}
        onSelectFloor={handleSelectElevatorFloor}
      />

      <IndoorMallStoreDialog
        store={activeIndoorStore}
        coins={passport.coins}
        onClose={() => setActiveIndoorStore(null)}
        onClaimOffer={handleClaimMallOffer}
      />

      <StreetFoodMenuDialog
        open={Boolean(streetFoodModal)}
        activeStall={streetFoodModal?.stall ?? null}
        activeVendor={streetFoodModal?.vendor ?? null}
        coins={passport.coins}
        onClose={() => setStreetFoodModal(null)}
        onOrderDish={handleOrderStreetFoodDish}
      />

      <JamBandFloatingDock
        activeInstrument={activeJamInstrument}
        onChangeInstrument={setActiveJamInstrument}
        onTriggerNote={handleTriggerJamNote}
        onClose={() => setActiveJamInstrument(null)}
      />

      <FlycamTourHudAndModal
        recordingCaption={flycamRecordingCaption}
        recordingProgressPct={flycamProgressPct}
        recordedVideoUrl={flycamVideoUrl}
        classCode={roomData.classCode}
        onCloseVideo={() =>
          setFlycamVideoUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return null;
          })
        }
      />

      <CityFishingDialog
        open={fishingOpen}
        spotLabel={fishingSpotLabel}
        caughtIds={caughtFishIds}
        onClose={() => setFishingOpen(false)}
        onCaughtCreature={handleCaughtSeaCreature}
      />

      {!tvMode && !isLockedForStudent && effectiveZone === "city" && (
        <LiveFishingHudOverlay
          angler={angler}
          coins={passport.coins}
          canCastHere={
            detectFishingWaterContext({
              x: selfPlayerRef.current.x,
              z: selfPlayerRef.current.z,
              yaw: selfPlayerRef.current.yaw,
              islandBounds: ZONE_BOUNDS.city,
              isOnBoatOrSea:
                (isDriving &&
                  (CITY_FLEET_BY_ID[activeCraftId]?.domain === "sea" ||
                    isPositionAtSea(
                      selfPlayerRef.current.x,
                      selfPlayerRef.current.z,
                      ZONE_BOUNDS.city
                    ))) ||
                Boolean(
                  passengerOfUserId &&
                    isPositionAtSea(
                      selfPlayerRef.current.x,
                      selfPlayerRef.current.z,
                      ZONE_BOUNDS.city
                    )
                ),
              isDiving,
            }).canCast
          }
          waterSpotLabel={
            detectFishingWaterContext({
              x: selfPlayerRef.current.x,
              z: selfPlayerRef.current.z,
              yaw: selfPlayerRef.current.yaw,
              islandBounds: ZONE_BOUNDS.city,
              isOnBoatOrSea:
                (isDriving &&
                  (CITY_FLEET_BY_ID[activeCraftId]?.domain === "sea" ||
                    isPositionAtSea(
                      selfPlayerRef.current.x,
                      selfPlayerRef.current.z,
                      ZONE_BOUNDS.city
                    ))) ||
                Boolean(
                  passengerOfUserId &&
                    isPositionAtSea(
                      selfPlayerRef.current.x,
                      selfPlayerRef.current.z,
                      ZONE_BOUNDS.city
                    )
                ),
              isDiving,
            }).spotLabel
          }
          session={liveFishingSession}
          onCastRod={handleStartFishingCast}
          onHookBite={handleHookFishingBite}
          onReelPull={handleReelFishingPull}
          onCancelCast={handleCancelFishingCast}
          onRepairEquippedRod={() =>
            handleRepairFishingRod(angler.equippedRodId)
          }
          onCycleBait={handleCycleFishingBait}
          onOpenBackpack={(tab) => handleOpenAnglerBackpack(tab ?? "my_rods")}
        />
      )}

      <AnglerBackpackAndShopDialog
        open={anglerBackpackOpen}
        initialTab={anglerBackpackTab}
        angler={angler}
        coins={passport.coins}
        nearHarborBonus={isNearHarborTackleShop(
          selfPlayerRef.current.x,
          selfPlayerRef.current.z
        )}
        onClose={() => setAnglerBackpackOpen(false)}
        onEquipRod={handleEquipOwnedRod}
        onBuyRod={handleBuyFishingRod}
        onUpgradeRod={handleUpgradeFishingRod}
        onRepairRod={handleRepairFishingRod}
        onSelectBait={handleSelectFishingBait}
        onBuyBaitPack={handleBuyFishingBaitPack}
        onSellSingleFish={handleSellSingleFish}
        onSellBatchFish={handleSellBatchFish}
        onToggleLockFish={handleToggleLockFish}
      />

      <BugCatchQuizDialog
        bug={activeCatchingBug}
        onClose={() => setActiveCatchingBug(null)}
        onSolved={handleSolvedBugMonster}
      />

      <BugDexCollectionDialog
        open={bugDexOpen}
        unlockedSpecies={unlockedBugSpecies}
        activeHuntCount={
          bugHunt ? bugHunt.bugs.filter((b) => !b.caughtByName).length : 0
        }
        onClose={() => setBugDexOpen(false)}
      />

      <OscarCeremonyDialog
        open={oscarCeremonyOpen}
        projects={roomData.projects}
        votes={oscarVotes}
        classCode={roomData.classCode}
        onClose={() => setOscarCeremonyOpen(false)}
        onSelectProject={(proj) => setActiveExpoProjectId(proj.id)}
      />

      <ServerRackPatchDialog
        rack={
          activePatchingRackId &&
          roomState.activeGame?.kind === "server_rescue"
            ? roomState.activeGame.racks.find(
                (r) => r.id === activePatchingRackId
              ) ?? null
            : null
        }
        onClose={() => setActivePatchingRackId(null)}
        onPatched={handleServerPatchedLocal}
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

      <GameFeedbackDialog
        open={feedbackOpen}
        classId={roomData.classId}
        classCode={roomData.classCode}
        isTeacher={isTeacher}
        contextBadge={(() => {
          const me =
            onlinePlayers.find(
              (p) => p.userId === roomData.currentUser.userId
            ) ?? selfPlayerRef.current;
          const locationText =
            effectiveZone === "city"
              ? (() => {
                  const area = detectCurrentNamedStreetOrArea(
                    me.x,
                    me.z,
                    ZONE_BOUNDS.city,
                    me.y
                  );
                  return `${area.emoji} ${area.label}`;
                })()
              : ZONE_META[effectiveZone].short;
          const gfxMeta = getGraphicsPresetConfig(graphicsQuality);
          return `${locationText} • Đồ họa ${gfxMeta.shortLabel}`;
        })()}
        onClose={() => setFeedbackOpen(false)}
        onNewCountChange={setNewFeedbackCount}
      />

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
          showToast(`⚽ ${msg}`, 3400);
        }}
      />

      <CityVenueHubDialog
        venueId={activeVenueHub}
        onClose={() => setActiveVenueHub(null)}
        onLiveScore={handleReportLiveScore}
        onShareAchievement={(msg) => {
          sendSpeech(msg, true);
          triggerEmote("fireworks");
          showToast(msg, 3500);
        }}
        onOrderProp={(propKind, itemName) => {
          equipFreshDrinkProp(propKind);
          showToast(`✋ Đã nhận ${itemName} cầm trực tiếp trên tay!`, 3200);
        }}
        onSummonTrackVehicle={() => {
          if (effectiveZone === "city" && !selfSeatedAt) {
            handleBoardCraft("f1_kart");
          }
        }}
      />

      <CityFleetDialog
        open={fleetOpen}
        activeCraftId={activeCraftId}
        isDriving={isDriving}
        isAtSea={isPositionAtSea(
          selfPlayerRef.current.x,
          selfPlayerRef.current.z,
          ZONE_BOUNDS.city
        )}
        onClose={() => setFleetOpen(false)}
        onSelectCraft={(cId, dock) => handleBoardCraft(cId, dock)}
        onDisembarkToShore={handleDisembarkToShore}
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

      <CityExpandedMapDialog
        open={expandedMapOpen}
        selfUserId={roomData.currentUser.userId}
        activeDistrict={activeDistrict}
        onlinePlayers={onlinePlayers}
        shuttles={liveShuttles}
        liveNpcs={liveNpcs}
        collectedCrystals={passport.collectedCrystals}
        visitedArchipelagoIds={visitedArchipelagoIds}
        onClose={() => setExpandedMapOpen(false)}
        onTeleportDistrict={teleportToCityDistrict}
        onSailToArchipelago={handleWarpToVietnamArchipelago}
        onWalkToWorldPoint={(wx, wz) => {
          commandApiRef.current?.walkToPoint(wx, wz);
          showToast("🧭 Đang tự động di chuyển tới điểm đã chọn trên Bản đồ!", 2200);
        }}
        onFocusPlayer={(uid) => {
          setFocusUserId(uid);
          window.setTimeout(() => setFocusUserId(null), 4000);
        }}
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
          setActiveCraftId(vehId);
          if (startNow && effectiveZone === "city" && !selfSeatedAt) {
            handleBoardCraft(vehId);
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
