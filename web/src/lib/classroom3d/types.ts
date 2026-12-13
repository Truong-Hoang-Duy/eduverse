import type { CommentItem } from "@/components/gallery/comment-section";
import type { ProjectView } from "@/components/project-card";
import type { CourseTrackKey } from "@/lib/course-theme";

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface AABB {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export type CameraMode = "isometric" | "third_person" | "first_person";
export type CityVenueHubId =
  | "basketball_court"
  | "racquet_court"
  | "beach_volleyball"
  | "kart_circuit"
  | "carnival_hub"
  | "observatory_hub"
  | "night_market";

export type CityDistrictId =
  | "central_plaza"
  | "academy"
  | "arcade_downtown"
  | "central_park"
  | "soccer_stadium"
  | "beach_pool"
  | "expo_stage"
  | "sports_complex"
  | "carnival_park"
  | "skate_kart_park"
  | "marina_market"
  | "observatory_hill"
  | "food_street"
  | "street_vendor_lane"
  | "sakura_book_alley"
  | "coastal_food_promenade"
  | "shopping_mall"
  | "highrise_tower";

export type RoomZone =
  | "city"
  | "classroom"
  | "arcade"
  | "walking_park"
  | "swimming_pool"
  | "soccer_field"
  | "library"
  | "ai_lab"
  | "cafe"
  | "theater"
  | "rooftop"
  | "expo"
  | "playground"
  | "arena";
export type WeatherKind =
  | "clear"
  | "sakura_breeze"
  | "lofi_rain"
  | "meteor_shower"
  | "double_rainbow";

export type TimeOfDay = "morning" | "sunset" | "studio_night";
export type GraphicsQuality = "low" | "balanced" | "high" | "ultra";
export type MapThemeId =
  | "studio"
  | "space_station"
  | "creative_park"
  | "kyoto_zen"
  | "nordic_glass"
  | "cyber_ocean";
export type RoomMode = "free" | "focus_code" | "demo_day" | "locked";

export type EmoteId =
  | "raise_hand"
  | "done"
  | "clap"
  | "fireworks"
  | "dance"
  | "heart"
  | "boba"
  | "thinking"
  | "speed_coder";

export type AvatarGender = "male" | "female";
export type OutfitStyleId =
  | "hoodie"
  | "polo_uniform"
  | "sport_jersey"
  | "pleated_skirt"
  | "summer_swim";

export type HairStyleId =
  | "neat"
  | "spiky"
  | "bob"
  | "ponytail"
  | "curly"
  | "side_part"
  | "twin_buns"
  | "wavy"
  | "buzz"
  | "anime_tuft"
  | "long_straight"
  | "twin_tails";

export type HeadAccessoryId =
  | "none"
  | "cap"
  | "grad_cap"
  | "headphones"
  | "cat_ears"
  | "crown";

export type EyewearId = "none" | "glasses" | "pixel_shades" | "vr_visor";
export type BackpackId = "none" | "studio_pack" | "jetpack" | "star_wings";
export type PetId =
  | "none"
  | "rubber_duck"
  | "luma_robot"
  | "coder_cat"
  | "pixel_dragon";
export type TrailAuraId = "none" | "sparkle" | "indigo_ring";

export interface AvatarConfig {
  gender?: AvatarGender;
  outfitStyle?: OutfitStyleId;
  skinTone: string;
  hairStyle: HairStyleId;
  hairColor: string;
  shirtColor: string;
  pantsColor: string;
  headAccessory: HeadAccessoryId;
  eyewear: EyewearId;
  backpack: BackpackId;
  pet: PetId;
  trailAura: TrailAuraId;
}

export interface AchievementProgress {
  hasDriveLink: boolean;
  projectReadinessPercent: number;
  commentsGivenCount: number;
  isTeacher: boolean;
}

export interface UnlockStatus {
  unlockedAccessories: HeadAccessoryId[];
  unlockedEyewear: EyewearId[];
  unlockedBackpacks: BackpackId[];
  unlockedPets: PetId[];
  unlockedAuras: TrailAuraId[];
  badgeTitle: string | null;
  milestones: {
    id: string;
    title: string;
    reward: string;
    done: boolean;
    progressLabel: string;
  }[];
}

export interface SeatSlot {
  id: string;
  kind: "desk" | "sofa" | "podium" | "audience";
  label: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  deskX?: number;
  deskZ?: number;
}

export interface ExpoBoothSlot {
  id: string;
  projectId: string | null;
  studentId: string | null;
  studentName: string;
  projectName: string;
  coverImageUrl: string | null;
  x: number;
  z: number;
  yaw: number;
}

export interface InteractableHint {
  kind:
    | "seat"
    | "expo"
    | "whiteboard"
    | "boba"
    | "podium"
    | "photo_booth"
    | "vending"
    | "bookshelf"
    | "jukebox"
    | "library_kiosk"
    | "ai_core"
    | "coffee_bar"
    | "popcorn_stand"
    | "koi_pond"
    | "arcade_hall"
    | "park_fountain"
    | "park_icecream"
    | "pool_bar"
    | "soccer_board"
    | "city_door"
    | "city_npc"
    | "bus_stop"
    | "city_shuttle"
    | "grabbable_prop"
    | "city_venue"
    | "fleet_craft"
    | "co_ride_vehicle"
    | "grand_prix_gate"
    | "bug_monster"
    | "fishing_spot"
    | "secret_island"
    | "jam_stage_pad"
    | "meteor_wish"
    | "server_rack"
    | "underwater_relic"
    | "underwater_megafauna"
    | "vietnam_archipelago"
    | "street_food_stall"
    | "roaming_vendor"
    | "building_elevator"
    | "mall_store";
  id: string;
  label: string;
  distance: number;
  projectId?: string;
}

export interface PlayerState {
  userId: string;
  fullName: string;
  role: "teacher" | "student";
  zone: RoomZone;
  x: number;
  y: number;
  z: number;
  yaw: number;
  targetX: number | null;
  targetZ: number | null;
  vx: number;
  vz: number;
  isRunning: boolean;
  isJumping: boolean;
  isDashing: boolean;
  seatedAt: string | null;
  isDriving?: boolean;
  isDiving?: boolean;
  vehicleId?: string | null;
  heldPropKind?: string | null;
  fishingRodTier?: number | null;
  passengerOfUserId?: string | null;
  passengerSeatIndex?: number;
  petEvolutionTier?: 1 | 2 | 3;
  starlightAuraUntil?: number;
  emote: EmoteId | null;
  emoteExpiresAt: number;
  speechBubble: string | null;
  speechExpiresAt: number;
  avatar: AvatarConfig;
  badgeTitle: string | null;
  lastUpdated: number;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface QuizArenaGameState {
  kind: "quiz_arena";
  status: "question" | "reveal" | "finished";
  questions: QuizQuestion[];
  currentIndex: number;
  phaseEndsAt: number;
  scores: Record<string, { name: string; score: number }>;
  /** userId -> selected option index (0..3) locked when timer ends */
  lastAnswers: Record<string, number | null>;
}

export interface BugBossOrb {
  id: string;
  x: number;
  z: number;
  collected: boolean;
}

export interface BossRaidGameState {
  kind: "boss_raid";
  status: "active" | "victory" | "defeat";
  bossName: string;
  bossX: number;
  bossZ: number;
  hp: number;
  maxHp: number;
  /** Góc quay tia laser quét vòng quanh sàn (rad) — tính đồng bộ từ startedAt */
  startedAt: number;
  endsAt: number;
  laserSpeed: number;
  dangerRings: { id: string; x: number; z: number; radius: number; explodesAt: number }[];
  orbs: BugBossOrb[];
  lastHitAt: number;
  damageByUser: Record<string, { name: string; damage: number }>;
}

export type LavaTileStatus = "safe" | "warning" | "lava";

export interface LavaTile {
  id: string;
  row: number;
  col: number;
  x: number;
  z: number;
  symbol: string;
  status: LavaTileStatus;
}

export interface LavaFloorGameState {
  kind: "lava_floor";
  status: "active" | "finished";
  round: number;
  phase: "countdown" | "dropping";
  phaseEndsAt: number;
  safeSymbolHint: string;
  tiles: LavaTile[];
  eliminated: Record<string, { name: string; round: number }>;
  survivors: { userId: string; name: string }[];
}

export type GemKind = "blue" | "gold_sky" | "turbo_magnet" | "trap_bug";

export interface GemEntity {
  id: string;
  kind: GemKind;
  x: number;
  y: number;
  z: number;
  points: number;
  collected: boolean;
}

export interface GemRushGameState {
  kind: "gem_rush";
  status: "active" | "finished";
  endsAt: number;
  wave: number;
  gems: GemEntity[];
  scores: Record<string, { name: string; score: number; bestCombo: number }>;
}

export interface SparkProjectile {
  id: string;
  ownerId: string;
  ownerName: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  color: string;
  expiresAt: number;
}

export interface JumpPad {
  id: string;
  x: number;
  z: number;
  radius: number;
  launchVy: number;
}

export interface SpeedBoostStrip {
  id: string;
  x: number;
  z: number;
  width: number;
  length: number;
}

export interface CodeFreezeGameState {
  kind: "code_freeze";
  status: "green" | "red" | "finished";
  round: number;
  nextSwitchAt: number;
  winners: string[];
  caughtUserIds: string[];
}

export type TeamSide = "blue" | "orange";

export interface TurfTile {
  id: string;
  row: number;
  col: number;
  x: number;
  z: number;
  owner: TeamSide | null;
}

export interface TurfWarGameState {
  kind: "turf_war";
  status: "active" | "finished";
  endsAt: number;
  teamByUser: Record<string, TeamSide>;
  tiles: TurfTile[];
  paintsByUser: Record<string, { name: string; team: TeamSide; count: number }>;
}

export interface FlagEntity {
  team: TeamSide;
  homeX: number;
  homeZ: number;
  x: number;
  z: number;
  carrierId: string | null;
  carrierName: string | null;
}

export interface CaptureFlagGameState {
  kind: "capture_flag";
  status: "active" | "finished";
  endsAt: number;
  targetScore: number;
  teamByUser: Record<string, TeamSide>;
  scores: { blue: number; orange: number };
  flags: { blue: FlagEntity; orange: FlagEntity };
  capturesByUser: Record<string, { name: string; team: TeamSide; count: number }>;
}

export interface GlassBridgeRow {
  rowIndex: number;
  z: number;
  prompt: string;
  leftLabel: string;
  rightLabel: string;
  safeSide: "left" | "right";
  brokenSide: "left" | "right" | null;
  revealedSafe: boolean;
}

export interface GlassBridgeGameState {
  kind: "glass_bridge";
  status: "active" | "finished";
  endsAt: number;
  rows: GlassBridgeRow[];
  finishers: { userId: string; name: string; finishedAt: number }[];
  fallsByUser: Record<string, number>;
}

export interface ServerRackTask {
  id: string;
  label: string;
  x: number;
  z: number;
  overheating: boolean;
  heat: number;
  bugPrompt: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
}

export interface ServerRescueGameState {
  kind: "server_rescue";
  status: "active" | "victory" | "defeat";
  endsAt: number;
  coreHeat: number;
  patchedCount: number;
  targetPatches: number;
  racks: ServerRackTask[];
  fixesByUser: Record<string, { name: string; count: number }>;
}

export type MiniGameState =
  | QuizArenaGameState
  | BossRaidGameState
  | LavaFloorGameState
  | GemRushGameState
  | TurfWarGameState
  | CaptureFlagGameState
  | CodeFreezeGameState
  | GlassBridgeGameState
  | ServerRescueGameState;

export interface SoccerBallState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  scoreLeft: number;
  scoreRight: number;
  lastGoalAt: number;
  lastKickerName: string | null;
}

export interface WhiteboardStroke {
  id: string;
  color: string;
  width: number;
  points: [number, number][];
  authorId: string;
}

export interface RoomState {
  mode: RoomMode;
  mapTheme: MapThemeId;
  timeOfDay: TimeOfDay;
  freeChatEnabled: boolean;
  spotlightUserId: string | null;
  spotlightSpinningUntil: number;
  presenterUserId: string | null;
  presentationProjectId: string | null;
  randomGroups: Record<string, number> | null;
  groupCount: number;
  activeGame: MiniGameState | null;
  photoBoothCountdown: number | null;
  photoBoothCapturedAt: number;
  bellPulseAt: number;
  fireworksAt: number;
  gatherPulseAt: number;
  weather?: WeatherKind;
  breakEndsAt?: number | null;
  oscarCeremonyOpen?: boolean;
  roomDisabledForStudents?: boolean;
  updatedAt: number;
}

export interface ClassroomRosterMember {
  userId: string;
  fullName: string;
  username: string | null;
  role: "teacher" | "student";
  avatar: AvatarConfig;
  badgeTitle: string | null;
}

export interface ClassroomProjectItem extends ProjectView {
  studentId: string;
  comments: CommentItem[];
}

export interface ClassroomSessionTopic {
  sessionNumber: number;
  title: string;
  content: string | null;
}

export interface ClassroomRoomData {
  classId: string;
  classCode: string;
  classDescription: string | null;
  courseCode: string;
  courseName: string;
  trackKey: CourseTrackKey;
  backHref: string;
  room3DEnabledForStudents?: boolean;
  currentUser: {
    userId: string;
    fullName: string;
    role: "teacher" | "student";
    avatar: AvatarConfig;
    unlocks: UnlockStatus;
    progress: AchievementProgress;
  };
  roster: ClassroomRosterMember[];
  projects: ClassroomProjectItem[];
  recentSessions: ClassroomSessionTopic[];
}
