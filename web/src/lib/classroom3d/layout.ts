import { ARCADE_MACHINES } from "./arcade-machines";
import {
  CITY_FLEET_BY_ID,
  CITY_HARBOR_DOCKS,
  type CityFleetCraftId,
} from "./city-fleet";
import {
  GRABBABLE_PROP_META,
  type GrabbablePropEntity,
} from "./city-grabbables";
import {
  CITY_ARCHITECTURAL_WALL_COLLIDERS,
  CITY_BUS_STOPS,
  CITY_DOORS,
  CITY_NPC_PEDESTRIANS,
  computeNpcTransformAtTime,
  type CityDoorId,
  type CityShuttleState,
} from "./city-life";
import {
  CITY_BUILDING_ELEVATORS,
  CITY_INDOOR_STORES,
  CITY_PERIMETER_FENCE_COLLIDERS,
  GROUND_FLOOR_NEW_BUILDING_COLLIDERS,
  MULTI_FLOOR_BUILDING_SEATS,
} from "./city-buildings";
import {
  CITY_FOOD_STALLS,
  CITY_STREET_SIGNPOSTS,
} from "./city-street-food";
import { JAM_STAGE_CENTER } from "./jam-flycam-director";
import { HARBOR_TACKLE_SHOP_POS } from "./ocean-angler";
import { VIETNAM_SEA_ARCHIPELAGOS } from "./ocean-diving";
import { getDeskStationByIndex, type DeskStationId } from "./desk-stations";
import type {
  AABB,
  CityDistrictId,
  ClassroomProjectItem,
  ExpoBoothSlot,
  InteractableHint,
  JumpPad,
  PlayerState,
  RoomZone,
  SeatSlot,
  SpeedBoostStrip,
  Vec3,
} from "./types";

export interface ZoneBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const ZONE_BOUNDS: Record<RoomZone, ZoneBounds> = {
  city: { minX: -116.0, maxX: 116.0, minZ: -92.0, maxZ: 92.0 },
  classroom: { minX: -12.4, maxX: 12.4, minZ: -9.8, maxZ: 9.8 },
  arcade: { minX: -12.8, maxX: 12.8, minZ: -9.8, maxZ: 9.8 },
  walking_park: { minX: -17.6, maxX: 17.6, minZ: -13.2, maxZ: 13.2 },
  swimming_pool: { minX: -17.2, maxX: 17.2, minZ: -12.6, maxZ: 12.6 },
  soccer_field: { minX: -19.2, maxX: 19.2, minZ: -13.4, maxZ: 13.4 },
  library: { minX: -12.6, maxX: 12.6, minZ: -9.8, maxZ: 9.8 },
  ai_lab: { minX: -12.8, maxX: 12.8, minZ: -9.8, maxZ: 9.8 },
  cafe: { minX: -12.4, maxX: 12.4, minZ: -9.8, maxZ: 9.8 },
  theater: { minX: -13.0, maxX: 13.0, minZ: -10.2, maxZ: 10.2 },
  rooftop: { minX: -13.2, maxX: 13.2, minZ: -10.0, maxZ: 10.0 },
  expo: { minX: -13.2, maxX: 13.2, minZ: -9.8, maxZ: 9.8 },
  playground: { minX: -13.6, maxX: 13.6, minZ: -10.4, maxZ: 10.4 },
  arena: { minX: -13.0, maxX: 13.0, minZ: -10.4, maxZ: 10.4 },
};

/** Giữ tương thích với các kiểm thử cũ (dùng biên sân rộng tiêu chuẩn). */
export const ROOM_BOUNDS = ZONE_BOUNDS.arena;

export const PLAYER_RADIUS = 0.44;

// Tọa độ chuẩn theo từng khu vực tách bạch (KHÔNG chồng chéo!)
export const WHITEBOARD_POS: Vec3 = { x: -8.3, y: 2.15, z: -10.05 };
export const PODIUM_SPOT_POS: Vec3 = { x: 0, y: 0.34, z: -7.1 };
export const CLASSROOM_JUKEBOX_POS: Vec3 = { x: -10.8, y: 0, z: -3.2 };
export const CLASSROOM_VENDING_POS: Vec3 = { x: 11.1, y: 0, z: -3.6 };
export const CLASSROOM_BOOKSHELF_POS: Vec3 = { x: 11.1, y: 0, z: 3.4 };

// Tọa độ điểm tương tác chính của 5 phòng chức năng mới
export const LIBRARY_KIOSK_POS: Vec3 = { x: 0, y: 0, z: -3.2 };
export const AI_LAB_CORE_POS: Vec3 = { x: 0, y: 0, z: -1.0 };
export const CAFE_BAR_POS: Vec3 = { x: 0, y: 0, z: -7.4 };
export const THEATER_POPCORN_POS: Vec3 = { x: -10.2, y: 0, z: 5.4 };
export const ROOFTOP_KOI_POS: Vec3 = { x: 0, y: 0, z: -0.6 };
export const ARCADE_HALL_POS: Vec3 = { x: 0, y: 0, z: -8.6 };

// Tọa độ 3 Không gian Mở Ngoài Trời (Công viên Dạo bộ · Hồ bơi Resort · Sân Bóng Đá 3-5-7)
export const PARK_FOUNTAIN_POS: Vec3 = { x: 0, y: 0, z: -0.6 };
export const PARK_ICECREAM_POS: Vec3 = { x: 11.8, y: 0, z: -7.4 };
export const POOL_BAR_POS: Vec3 = { x: 12.4, y: 0, z: -7.2 };
export const SOCCER_BOARD_POS: Vec3 = { x: 0, y: 0, z: -11.4 };

export const SWIMMING_POOL_WATER_BOUNDS = {
  minX: -9.4,
  maxX: 5.4,
  minZ: -5.2,
  maxZ: 5.2,
} as const;

/** Hồ bơi Resort Bờ Biển nằm ở Khu Đông-Nam trong Thành phố Học viện (`city`). */
export const CITY_POOL_WATER_BOUNDS = {
  minX: 25.0,
  maxX: 41.0,
  minZ: 17.0,
  maxZ: 28.5,
} as const;

export function isInsideSwimmingPool(
  x: number,
  z: number,
  zone: RoomZone
): boolean {
  if (zone === "city") {
    return (
      x >= CITY_POOL_WATER_BOUNDS.minX &&
      x <= CITY_POOL_WATER_BOUNDS.maxX &&
      z >= CITY_POOL_WATER_BOUNDS.minZ &&
      z <= CITY_POOL_WATER_BOUNDS.maxZ
    );
  }
  if (zone !== "swimming_pool") return false;
  return (
    x >= SWIMMING_POOL_WATER_BOUNDS.minX &&
    x <= SWIMMING_POOL_WATER_BOUNDS.maxX &&
    z >= SWIMMING_POOL_WATER_BOUNDS.minZ &&
    z <= SWIMMING_POOL_WATER_BOUNDS.maxZ
  );
}

// Khu Sân chơi Giải lao (playground)
export const BOBA_COUNTER_POS: Vec3 = { x: 9.2, y: 0, z: -6.4 };
export const PHOTO_BOOTH_CENTER: Vec3 = { x: 7.4, y: 0, z: 4.8 };
export interface SoccerPitchBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  leftGoalX: number;
  rightGoalX: number;
  goalMinZ: number;
  goalMaxZ: number;
}

export const SOCCER_BOUNDS: SoccerPitchBounds = {
  minX: -11.8,
  maxX: -1.4,
  minZ: -4.2,
  maxZ: 5.4,
  leftGoalX: -11.6,
  rightGoalX: -1.6,
  goalMinZ: -0.5,
  goalMaxZ: 1.7,
};

/** Sân Bóng Đá Cỏ Nhân Tạo 3-5-7 rộng lớn chuẩn giải đấu! */
export const SOCCER_357_BOUNDS: SoccerPitchBounds = {
  minX: -15.6,
  maxX: 15.6,
  minZ: -9.2,
  maxZ: 9.2,
  leftGoalX: -15.35,
  rightGoalX: 15.35,
  goalMinZ: -2.35,
  goalMaxZ: 2.35,
};

/** Sân Vận Động Bóng Đá 3-5-7 nằm ở Khu Nam Trung Tâm của Thành phố (`city`). */
export const CITY_SOCCER_357_BOUNDS: SoccerPitchBounds = {
  minX: -13.6,
  maxX: 13.6,
  minZ: 17.5,
  maxZ: 34.5,
  leftGoalX: -13.35,
  rightGoalX: 13.35,
  goalMinZ: 23.7,
  goalMaxZ: 28.3,
};

export function getActiveSoccerBounds(zone: RoomZone): SoccerPitchBounds {
  if (zone === "city") return CITY_SOCCER_357_BOUNDS;
  return zone === "soccer_field" ? SOCCER_357_BOUNDS : SOCCER_BOUNDS;
}

/** Tọa độ chuẩn của toàn bộ công trình tương tác trong Thành Phố Học Viện CodeLuma (`108m × 88m`). */
export const CITY_LANDMARKS = {
  fountain: { x: 0, y: 0, z: 0 } as Vec3,
  podium: { x: -24.0, y: 0.34, z: -32.6 } as Vec3,
  teacherDesk: { x: -28.2, y: 0, z: -33.2 } as Vec3,
  whiteboard: { x: -31.8, y: 2.15, z: -35.85 } as Vec3,
  tv: { x: -21.4, y: 3.05, z: -35.8 } as Vec3,
  jukebox: { x: -35.6, y: 0, z: -22.5 } as Vec3,
  vending: { x: -12.4, y: 0, z: -25.0 } as Vec3,
  bookshelf: { x: -12.4, y: 0, z: -18.5 } as Vec3,
  libraryKiosk: { x: -44.8, y: 0, z: -30.5 } as Vec3,
  aiCore: { x: -44.8, y: 0, z: -18.5 } as Vec3,
  arcadeOrigin: { x: 21.0, y: 0, z: -26.2 } as Vec3,
  arcadeHall: { x: 21.0, y: 0, z: -34.8 } as Vec3,
  cafeBar: { x: 13.0, y: 0, z: -13.8 } as Vec3,
  bobaBar: { x: 29.0, y: 0, z: -13.8 } as Vec3,
  stagePodium: { x: 43.5, y: 0.35, z: -34.2 } as Vec3,
  popcornStand: { x: 37.2, y: 0, z: -29.8 } as Vec3,
  iceCream: { x: -22.5, y: 0, z: 12.5 } as Vec3,
  koiPond: { x: -31.5, y: 0, z: 24.5 } as Vec3,
  photoBooth: { x: -23.0, y: 0, z: 35.5 } as Vec3,
  soccerBoard: { x: 0, y: 0, z: 14.0 } as Vec3,
  poolBar: { x: 46.5, y: 0, z: 33.5 } as Vec3,
  basketballBoard: { x: -62.5, y: 0, z: -20.0 } as Vec3,
  racquetBoard: { x: -62.5, y: 0, z: 20.0 } as Vec3,
  carnivalHub: { x: 0.0, y: 0, z: -48.5 } as Vec3,
  kartHub: { x: 60.5, y: 0, z: -18.0 } as Vec3,
  beachVolleyballBoard: { x: 60.5, y: 0, z: 34.0 } as Vec3,
  nightMarketStall: { x: 34.0, y: 0, z: 50.0 } as Vec3,
  observatoryDome: { x: -60.0, y: 0, z: 52.5 } as Vec3,
} as const;

export interface CityDistrictMeta {
  id: CityDistrictId;
  emoji: string;
  shortLabel: string;
  label: string;
  desc: string;
  accentHex: string;
  spawn: { x: number; z: number; yaw: number };
}

export const CITY_DISTRICTS: CityDistrictMeta[] = [
  {
    id: "central_plaza",
    emoji: "⛲",
    shortLabel: "Quảng Trường",
    label: "Quảng Trường Đài Phun Nước Trung Tâm",
    desc: "Ngã tư Đại lộ Trung tâm · Tung xu ước nguyện · Gọi xe [V]",
    accentHex: "#0EA5E9",
    spawn: { x: 0, z: 5.8, yaw: Math.PI },
  },
  {
    id: "academy",
    emoji: "🏫",
    shortLabel: "Trường Học",
    label: "Trường Học CodeLuma · Thư Viện & Phòng Lab AI",
    desc: "16 Máy tính VS Code · Bảng trắng 3D · Tủ sách & Robot AI",
    accentHex: "#2B8A9C",
    spawn: { x: -24.0, z: -7.1, yaw: Math.PI },
  },
  {
    id: "shopping_mall",
    emoji: "🏬",
    shortLabel: "Trung Tâm TM",
    label: "Trung Tâm Thương Mại 2 Tầng CodeLuma Plaza",
    desc: "Đi vào trong · Thang cuốn & Thang máy · LumaStore, Thời trang & Rạp phim Tầng 2",
    accentHex: "#EC4899",
    spawn: { x: 65.0, z: -39.2, yaw: Math.PI },
  },
  {
    id: "highrise_tower",
    emoji: "🏙️",
    shortLabel: "Tòa Cao Tầng",
    label: "Tòa Tháp Cao Tầng 3 Tầng CodeLuma SkyTower",
    desc: "Đi cầu thang bộ & Thang máy kính · Văn phòng Tầng 2 · Sân thượng Skydeck Tầng 3",
    accentHex: "#0EA5E9",
    spawn: { x: -71.0, z: -39.2, yaw: Math.PI },
  },
  {
    id: "food_street",
    emoji: "🍜",
    shortLabel: "Phố Ẩm Thực",
    label: "Phố Ẩm Thực Việt Nam (Phở · Bánh Mì · Bún Chả)",
    desc: "Phố gạch đỏ đèn lồng · Phở bò, Bánh mì Sài Gòn, Nước mía, Chè Huế",
    accentHex: "#EF4444",
    spawn: { x: 35.5, z: 71.5, yaw: 0 },
  },
  {
    id: "street_vendor_lane",
    emoji: "🚲",
    shortLabel: "Phố Hàng Rong",
    label: "Phố Hàng Rong & Quà Vặt Tuổi Thơ",
    desc: "Gánh Bắp nướng mỡ hành · Bánh tráng trộn · Cá viên chiên · Xe kem dạo",
    accentHex: "#F59E0B",
    spawn: { x: -91.5, z: 10.0, yaw: -Math.PI / 2 },
  },
  {
    id: "sakura_book_alley",
    emoji: "🏮",
    shortLabel: "Phố Đèn Lồng",
    label: "Phố Đèn Lồng · Hoa Anh Đào & Bánh Bao Nóng",
    desc: "Con phố đá xanh rợp hoa đào · Bánh bao xửng tre, Takoyaki & Sách",
    accentHex: "#EC4899",
    spawn: { x: 91.5, z: -12.0, yaw: Math.PI / 2 },
  },
  {
    id: "coastal_food_promenade",
    emoji: "🥐",
    shortLabel: "Phố Xe Đồ Ăn",
    label: "Phố Xe Đồ Ăn Lưu Động Pastel Bờ Bắc",
    desc: "Dãy xe Food-Truck Burger, Bánh Crepe, Trà đào & Đèn dây ngắm biển",
    accentHex: "#38BDF8",
    spawn: { x: -44.0, z: -71.5, yaw: Math.PI },
  },
  {
    id: "arcade_downtown",
    emoji: "🕹️",
    shortLabel: "Khu Trò Chơi",
    label: "Khu Trò Chơi Điện Tử & Quán Trà Sữa",
    desc: "8 Máy thùng 3D · Kho 24 Game · Đấu 1v1 · Cafe & Trà sữa",
    accentHex: "#EC4899",
    spawn: { x: 21.0, z: -7.1, yaw: Math.PI },
  },
  {
    id: "expo_stage",
    emoji: "🚀",
    shortLabel: "Khu Triển Lãm",
    label: "Khu Triển Lãm Sản Phẩm & Sân Khấu Demo",
    desc: "Gian hàng chơi thử Live · Bình chọn Oscar · Sân khấu thuyết trình",
    accentHex: "#F59E0B",
    spawn: { x: 43.5, z: -7.1, yaw: Math.PI },
  },
  {
    id: "central_park",
    emoji: "🌳",
    shortLabel: "Công Viên Hồ Koi",
    label: "Công Viên Cây Xanh & Hồ Cá Koi",
    desc: "Đàn Guitar Picnic · Xe kem · Xích đu · Hồ cá Koi · Chụp ảnh lớp",
    accentHex: "#10B981",
    spawn: { x: -25.0, z: 8.2, yaw: 0 },
  },
  {
    id: "soccer_stadium",
    emoji: "⚽",
    shortLabel: "Sân Bóng Đá",
    label: "Sân Vận Động Bóng Đá",
    desc: "Mở cổng sân bóng [E] · Sút xa [F] · Đá giao hữu & Sút phạt đền",
    accentHex: "#22C55E",
    spawn: { x: 0, z: 10.6, yaw: 0 },
  },
  {
    id: "beach_pool",
    emoji: "🏊",
    shortLabel: "Hồ Bơi Biển",
    label: "Hồ Bơi Bờ Biển & Quầy Dừa Tươi",
    desc: "Hồ bơi 4 làn mát lạnh · Cầu nhảy lò xo · Bãi Tắm Cát Vàng",
    accentHex: "#06B6D4",
    spawn: { x: 26.0, z: 8.1, yaw: 0 },
  },
  {
    id: "sports_complex",
    emoji: "🏀",
    shortLabel: "Sân Bóng Rổ",
    label: "Sân Bóng Rổ 3x3 · Cầu Lông & Pickleball",
    desc: "Ném bóng rổ 3D trực tiếp vào rổ · Sân Đôi Cầu lông & Pickleball",
    accentHex: "#F97316",
    spawn: { x: -57.5, z: 0.0, yaw: -Math.PI / 2 },
  },
  {
    id: "carnival_park",
    emoji: "🎡",
    shortLabel: "Khu Đu Quay",
    label: "Khu Vui Chơi Đu Quay Ngựa Gỗ & Bạt Nhún",
    desc: "Vòng quay Ngựa gỗ 3D · Xe điện đụng · 3 Bạt nhún bật siêu cao",
    accentHex: "#F43F5E",
    spawn: { x: 0.0, z: -44.8, yaw: Math.PI },
  },
  {
    id: "skate_kart_park",
    emoji: "🏎️",
    shortLabel: "Trường Đua Xe",
    label: "Trường Đua Xe F1 & Sân Trượt Ván",
    desc: "Đua xe F1 nhiều người · Dải tăng tốc Turbo · Lòng chảo Skatepark",
    accentHex: "#EAB308",
    spawn: { x: 57.5, z: -6.5, yaw: Math.PI / 2 },
  },
  {
    id: "marina_market",
    emoji: "⚓",
    shortLabel: "Bến Du Thuyền",
    label: "Bến Du Thuyền · Tàu Ngầm & Bóng Chuyền Biển",
    desc: "Hạ thủy Du thuyền, Tàu ngầm [B] · Ra Hoàng Sa – Trường Sa · Bóng chuyền",
    accentHex: "#FB923C",
    spawn: { x: 60.0, z: 82.0, yaw: 0 },
  },
  {
    id: "observatory_hill",
    emoji: "🔭",
    shortLabel: "Đồi Thiên Văn",
    label: "Đồi Thiên Văn Vũ Trụ · Lửa Trại & Trực Thăng",
    desc: "Kính viễn vọng ngắm 6 Hành tinh · Lửa trại · Cất cánh Trực thăng",
    accentHex: "#818CF8",
    spawn: { x: -46.0, z: 45.2, yaw: 0 },
  },
];

export function getCityDistrictSpawnPoint(
  districtId: CityDistrictId,
  userId: string = "u"
): { x: number; z: number; yaw: number } {
  const found =
    CITY_DISTRICTS.find((d) => d.id === districtId) ?? CITY_DISTRICTS[0];
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = (hash * 31 + userId.charCodeAt(i)) >>> 0;
  }
  const jitterX = ((hash % 5) - 2) * 0.65;
  return {
    x: found.spawn.x + jitterX,
    z: found.spawn.z,
    yaw: found.spawn.yaw,
  };
}

/** 3 Bệ phóng Nhảy Cao đặt thoáng đãng ở Sân chơi & Đấu trường (KHÔNG đặt trong lớp học!). */
export const JUMP_PADS: JumpPad[] = [
  { id: "pad-nw", x: -9.2, z: -6.6, radius: 1.05, launchVy: 13.2 },
  { id: "pad-ne", x: 9.2, z: -6.6, radius: 1.05, launchVy: 13.2 },
  { id: "pad-south", x: 0, z: 7.8, radius: 1.05, launchVy: 13.2 },
];

/** 2 Dải Sàn Tăng Tốc đặt thoáng ở Sân chơi & Đấu trường. */
export const SPEED_BOOST_STRIPS: SpeedBoostStrip[] = [
  { id: "boost-west", x: -6.6, z: 0.4, width: 1.5, length: 3.0 },
  { id: "boost-east", x: 6.6, z: 0.4, width: 1.5, length: 3.0 },
];

export function getZoneJumpPads(zone: RoomZone): JumpPad[] {
  if (zone === "arena") return JUMP_PADS;
  if (zone === "playground") {
    return [
      { id: "pg-pad-1", x: -6.6, z: -7.8, radius: 1.05, launchVy: 13.2 },
      { id: "pg-pad-2", x: 0.6, z: 7.8, radius: 1.05, launchVy: 13.2 },
    ];
  }
  if (zone === "city") {
    return [
      {
        id: "city-pool-diving-board",
        x: 23.6,
        z: 22.75,
        radius: 1.25,
        launchVy: 12.6,
      },
      {
        id: "city-park-pad",
        x: -34.0,
        z: 12.0,
        radius: 1.15,
        launchVy: 13.0,
      },
      {
        id: "city-trampoline-1",
        x: 19.5,
        z: -56.0,
        radius: 1.45,
        launchVy: 15.2,
      },
      {
        id: "city-trampoline-2",
        x: 24.0,
        z: -56.0,
        radius: 1.45,
        launchVy: 15.6,
      },
      {
        id: "city-trampoline-3",
        x: 28.5,
        z: -56.0,
        radius: 1.45,
        launchVy: 15.2,
      },
      {
        id: "city-skate-pad",
        x: 71.0,
        z: 14.0,
        radius: 1.35,
        launchVy: 14.2,
      },
    ];
  }
  if (zone === "swimming_pool") {
    // Cầu nhảy lò xo tung người bay vọt xuống Hồ Bơi!
    return [
      { id: "pool-diving-board", x: -10.4, z: 0, radius: 1.15, launchVy: 12.6 },
    ];
  }
  return [];
}

export function getZoneSpeedStrips(zone: RoomZone): SpeedBoostStrip[] {
  if (zone === "arena") return SPEED_BOOST_STRIPS;
  if (zone === "playground") {
    return [{ id: "pg-boost", x: 1.4, z: -2.2, width: 1.5, length: 3.0 }];
  }
  if (zone === "city") {
    return [
      { id: "city-kart-boost-1", x: 64.5, z: -21.0, width: 2.2, length: 4.2 },
      { id: "city-kart-boost-2", x: 79.5, z: -21.0, width: 2.2, length: 4.2 },
      { id: "city-bumper-boost", x: 0.0, z: -56.0, width: 2.6, length: 3.8 },
    ];
  }
  return [];
}

export function findActiveJumpPad(
  x: number,
  z: number,
  zone: RoomZone = "arena"
): JumpPad | null {
  for (const pad of getZoneJumpPads(zone)) {
    if (Math.hypot(x - pad.x, z - pad.z) <= pad.radius) {
      return pad;
    }
  }
  return null;
}

export function isOnSpeedBoostStrip(
  x: number,
  z: number,
  zone: RoomZone = "arena"
): boolean {
  for (const strip of getZoneSpeedStrips(zone)) {
    if (
      Math.abs(x - strip.x) <= strip.width / 2 &&
      Math.abs(z - strip.z) <= strip.length / 2
    ) {
      return true;
    }
  }
  return false;
}

export interface QuizZoneBox {
  index: 0 | 1 | 2 | 3;
  letter: "A" | "B" | "C" | "D";
  color: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  centerX: number;
  centerZ: number;
}

/** 4 ô sáng A/B/C/D đối xứng chính giữa Đấu trường Sạch 100% (không còn bàn ghế đè lên!). */
export const QUIZ_ZONES: QuizZoneBox[] = [
  {
    index: 0,
    letter: "A",
    color: "#EF4444",
    minX: -9.8,
    maxX: -0.9,
    minZ: -6.2,
    maxZ: -0.5,
    centerX: -5.35,
    centerZ: -3.35,
  },
  {
    index: 1,
    letter: "B",
    color: "#3B82F6",
    minX: 0.9,
    maxX: 9.8,
    minZ: -6.2,
    maxZ: -0.5,
    centerX: 5.35,
    centerZ: -3.35,
  },
  {
    index: 2,
    letter: "C",
    color: "#F59E0B",
    minX: -9.8,
    maxX: -0.9,
    minZ: 0.9,
    maxZ: 6.6,
    centerX: -5.35,
    centerZ: 3.75,
  },
  {
    index: 3,
    letter: "D",
    color: "#10B981",
    minX: 0.9,
    maxX: 9.8,
    minZ: 0.9,
    maxZ: 6.6,
    centerX: 5.35,
    centerZ: 3.75,
  },
];

export const TEAM_ZONE_COLORS = ["#6366F1", "#10B981", "#F59E0B", "#EC4899"];

export interface ClassroomLayout {
  zone: RoomZone;
  bounds: ZoneBounds;
  desks: {
    id: string;
    deskNumber: number;
    stationId: DeskStationId;
    x: number;
    z: number;
    seatId: string;
  }[];
  seats: SeatSlot[];
  expoBooths: ExpoBoothSlot[];
  colliders: AABB[];
}

/**
 * Sinh bố cục chuyên biệt, thoáng rộng, 0 chồng hình cho từng phòng trong 4 khu:
 * - `classroom`: Phòng học Studio gọn gàng, lối đi giữa rộng 4.2m.
 * - `expo`: Phòng tranh Triển lãm Sản phẩm cuối khóa 3D riêng biệt.
 * - `playground`: Sân chơi cỏ xanh (Bóng đá, Sofa, Trà sữa, Bệ phóng, Photo Booth).
 * - `arena`: Đấu trường Mini-Game 3D trống sạch 100% không bàn ghế!
 */
export function buildZoneLayout(
  zone: RoomZone,
  studentCount: number,
  projects: ClassroomProjectItem[]
): ClassroomLayout {
  const bounds = ZONE_BOUNDS[zone];
  const desks: ClassroomLayout["desks"] = [];
  const seats: SeatSlot[] = [];
  const expoBooths: ExpoBoothSlot[] = [];
  const colliders: AABB[] = [];

  if (zone === "city") {
    // ===================== THÀNH PHỐ HỌC VIỆN CODELUMA (6 KHU PHỐ LIÊN HOÀN TRÊN 1 BẢN ĐỒ!) =====================
    colliders.push(...CITY_ARCHITECTURAL_WALL_COLLIDERS);
    colliders.push({
      id: "city-central-fountain",
      minX: CITY_LANDMARKS.fountain.x - 2.1,
      maxX: CITY_LANDMARKS.fountain.x + 2.1,
      minZ: CITY_LANDMARKS.fountain.z - 2.1,
      maxZ: CITY_LANDMARKS.fountain.z + 2.1,
    });

    // 1) KHU TÂY-BẮC: TÒA HỌC VIỆN CHÍNH (16–20 máy tính VS Code + Bảng trắng + TV + Thư viện + Lab AI)
    colliders.push(
      {
        id: "city-teacher-desk",
        minX: CITY_LANDMARKS.teacherDesk.x - 1.4,
        maxX: CITY_LANDMARKS.teacherDesk.x + 1.4,
        minZ: CITY_LANDMARKS.teacherDesk.z - 0.65,
        maxZ: CITY_LANDMARKS.teacherDesk.z + 0.65,
      },
      {
        id: "city-jukebox",
        minX: CITY_LANDMARKS.jukebox.x - 0.5,
        maxX: CITY_LANDMARKS.jukebox.x + 0.5,
        minZ: CITY_LANDMARKS.jukebox.z - 0.7,
        maxZ: CITY_LANDMARKS.jukebox.z + 0.7,
      },
      {
        id: "city-vending",
        minX: CITY_LANDMARKS.vending.x - 0.55,
        maxX: CITY_LANDMARKS.vending.x + 0.55,
        minZ: CITY_LANDMARKS.vending.z - 0.75,
        maxZ: CITY_LANDMARKS.vending.z + 0.75,
      },
      {
        id: "city-bookshelf",
        minX: CITY_LANDMARKS.bookshelf.x - 0.5,
        maxX: CITY_LANDMARKS.bookshelf.x + 0.5,
        minZ: CITY_LANDMARKS.bookshelf.z - 1.05,
        maxZ: CITY_LANDMARKS.bookshelf.z + 1.05,
      },
      {
        id: "city-academy-backwall",
        minX: -51.5,
        maxX: -11.0,
        minZ: -36.8,
        maxZ: -35.7,
      }
    );
    seats.push({
      id: "seat-teacher",
      kind: "podium",
      label: "Bàn Thầy giáo · Tòa Học viện",
      x: CITY_LANDMARKS.teacherDesk.x,
      y: 0.3,
      z: CITY_LANDMARKS.teacherDesk.z - 1.05,
      yaw: 0,
    });

    const deskCount = Math.max(
      16,
      Math.min(20, Math.ceil(Math.max(studentCount, 16) / 4) * 4)
    );
    const colXs = [-32.2, -28.4, -19.6, -15.8];
    const rows = Math.ceil(deskCount / 4);
    const startZ = -27.8;
    const rowSpacing = rows <= 4 ? 3.1 : 2.6;

    let dIdx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < 4; c++) {
        if (dIdx >= deskCount) break;
        const x = colXs[c];
        const z = startZ + r * rowSpacing;
        const deskNumber = dIdx + 1;
        const station = getDeskStationByIndex(dIdx);
        const deskId = `desk-${deskNumber}`;
        const seatId = `seat-desk-${deskNumber}`;

        desks.push({
          id: deskId,
          deskNumber,
          stationId: station.id,
          x,
          z,
          seatId,
        });
        seats.push({
          id: seatId,
          kind: "desk",
          label: `Máy #${deskNumber} · ${station.emoji} ${station.shortName}`,
          x,
          y: 0.08,
          z: z + 0.92,
          yaw: Math.PI,
          deskX: x,
          deskZ: z,
        });
        colliders.push({
          id: `collider-${deskId}`,
          minX: x - 1.0,
          maxX: x + 1.0,
          minZ: z - 0.5,
          maxZ: z + 0.5,
        });
        dIdx++;
      }
    }

    // Cánh Tây Học viện: Thư viện Code + Phòng Lab AI
    colliders.push(
      {
        id: "city-library-kiosk",
        minX: CITY_LANDMARKS.libraryKiosk.x - 1.1,
        maxX: CITY_LANDMARKS.libraryKiosk.x + 1.1,
        minZ: CITY_LANDMARKS.libraryKiosk.z - 1.1,
        maxZ: CITY_LANDMARKS.libraryKiosk.z + 1.1,
      },
      {
        id: "city-ai-core",
        minX: CITY_LANDMARKS.aiCore.x - 1.2,
        maxX: CITY_LANDMARKS.aiCore.x + 1.2,
        minZ: CITY_LANDMARKS.aiCore.z - 1.2,
        maxZ: CITY_LANDMARKS.aiCore.z + 1.2,
      }
    );

    const cityLibTables: [number, number][] = [
      [-48.2, -25.4],
      [-41.4, -25.4],
    ];
    cityLibTables.forEach(([tx, tz], ti) => {
      colliders.push({
        id: `city-lib-table-${ti + 1}`,
        minX: tx - 1.4,
        maxX: tx + 1.4,
        minZ: tz - 0.65,
        maxZ: tz + 0.65,
      });
      seats.push(
        {
          id: `seat-lib-${ti * 2 + 1}`,
          kind: "sofa",
          label: `Bàn Thư viện #${ti * 2 + 1}`,
          x: tx - 0.65,
          y: 0.08,
          z: tz + 1.05,
          yaw: Math.PI,
        },
        {
          id: `seat-lib-${ti * 2 + 2}`,
          kind: "sofa",
          label: `Bàn Thư viện #${ti * 2 + 2}`,
          x: tx + 0.65,
          y: 0.08,
          z: tz + 1.05,
          yaw: Math.PI,
        }
      );
    });

    const cityLabStations: [number, number][] = [
      [-48.2, -13.6],
      [-41.4, -13.6],
    ];
    cityLabStations.forEach(([lx, lz], li) => {
      colliders.push({
        id: `city-lab-table-${li + 1}`,
        minX: lx - 1.4,
        maxX: lx + 1.4,
        minZ: lz - 0.65,
        maxZ: lz + 0.65,
      });
      seats.push(
        {
          id: `seat-lab-${li * 2 + 1}`,
          kind: "sofa",
          label: `Trạm Robot AI #${li * 2 + 1}`,
          x: lx - 0.65,
          y: 0.08,
          z: lz + 1.05,
          yaw: Math.PI,
        },
        {
          id: `seat-lab-${li * 2 + 2}`,
          kind: "sofa",
          label: `Trạm Robot AI #${li * 2 + 2}`,
          x: lx + 0.65,
          y: 0.08,
          z: lz + 1.05,
          yaw: Math.PI,
        }
      );
    });

    // 2) KHU ĐÔNG-BẮC: PHỐ GAME CYBER ARCADE (8 máy thùng 3D + Bảng vàng) & QUÁN CAFE GÓC PHỐ
    colliders.push(
      {
        id: "city-arcade-backwall",
        minX: 9.0,
        maxX: 33.0,
        minZ: -37.0,
        maxZ: -36.1,
      },
      {
        id: "city-arcade-hall",
        minX: CITY_LANDMARKS.arcadeHall.x - 1.5,
        maxX: CITY_LANDMARKS.arcadeHall.x + 1.5,
        minZ: CITY_LANDMARKS.arcadeHall.z - 1.4,
        maxZ: CITY_LANDMARKS.arcadeHall.z + 1.4,
      }
    );

    const arcOx = CITY_LANDMARKS.arcadeOrigin.x;
    const arcOz = CITY_LANDMARKS.arcadeOrigin.z;
    for (const m of ARCADE_MACHINES) {
      const mx = arcOx + m.pos.x;
      const mz = arcOz + m.pos.z;
      colliders.push({
        id: `city-arcade-${m.id}`,
        minX: mx - 1.05,
        maxX: mx + 1.05,
        minZ: mz - 1.15,
        maxZ: mz + 0.95,
      });
      seats.push({
        id: m.seatId,
        kind: "audience",
        label: `Máy Arcade #${m.machineNumber} · ${m.emoji} ${m.shortName}`,
        x: mx + (m.pos.seatOffsetX ?? 0),
        y: 0,
        z: mz + m.pos.seatOffsetZ,
        yaw: Math.PI,
      });
    }

    colliders.push(
      {
        id: "city-cafe-bar",
        minX: CITY_LANDMARKS.cafeBar.x - 1.9,
        maxX: CITY_LANDMARKS.cafeBar.x + 1.9,
        minZ: CITY_LANDMARKS.cafeBar.z - 0.85,
        maxZ: CITY_LANDMARKS.cafeBar.z + 0.85,
      },
      {
        id: "city-boba-bar",
        minX: CITY_LANDMARKS.bobaBar.x - 1.7,
        maxX: CITY_LANDMARKS.bobaBar.x + 1.7,
        minZ: CITY_LANDMARKS.bobaBar.z - 0.85,
        maxZ: CITY_LANDMARKS.bobaBar.z + 0.85,
      }
    );

    const cafeXs = [12.0, 18.0, 24.0, 30.0];
    cafeXs.forEach((cx, gi) => {
      const cz = -10.4;
      colliders.push({
        id: `city-cafe-table-${gi + 1}`,
        minX: cx - 0.85,
        maxX: cx + 0.85,
        minZ: cz - 0.85,
        maxZ: cz + 0.85,
      });
      seats.push(
        {
          id: `seat-cafe-g${gi + 1}-1`,
          kind: "sofa",
          label: `Bàn Cafe Nhóm ${gi + 1} · Ghế 1`,
          x: cx - 1.15,
          y: 0.06,
          z: cz,
          yaw: Math.PI / 2,
        },
        {
          id: `seat-cafe-g${gi + 1}-2`,
          kind: "sofa",
          label: `Bàn Cafe Nhóm ${gi + 1} · Ghế 2`,
          x: cx + 1.15,
          y: 0.06,
          z: cz,
          yaw: -Math.PI / 2,
        }
      );
    });

    // 3) PHỐ TRIỂN LÃM SẢN PHẨM & SÂN KHẤU DEMO DAY (Cánh Đông `x: 36..51`)
    colliders.push({
      id: "city-popcorn-stand",
      minX: CITY_LANDMARKS.popcornStand.x - 0.85,
      maxX: CITY_LANDMARKS.popcornStand.x + 0.85,
      minZ: CITY_LANDMARKS.popcornStand.z - 0.85,
      maxZ: CITY_LANDMARKS.popcornStand.z + 0.85,
    });
    seats.push({
      id: "seat-theater-podium",
      kind: "sofa",
      label: "Bục Diễn Giả Sân Khấu Demo Day",
      x: CITY_LANDMARKS.stagePodium.x,
      y: 0.35,
      z: CITY_LANDMARKS.stagePodium.z,
      yaw: 0,
    });
    [-3.0, -1.0, 1.0, 3.0].forEach((ox, ai) => {
      seats.push({
        id: `seat-theater-r1-${ai + 1}`,
        kind: "audience",
        label: `Ghế Khán Giả Sân Khấu #${ai + 1}`,
        x: CITY_LANDMARKS.stagePodium.x + ox,
        y: 0.06,
        z: -29.8,
        yaw: Math.PI,
      });
    });

    const boothTotal = Math.max(6, Math.min(10, Math.max(projects.length, 6)));
    const perSide = Math.ceil(boothTotal / 2);
    for (let i = 0; i < boothTotal; i++) {
      const project = projects[i] ?? null;
      const isLeft = i < perSide;
      const row = isLeft ? i : i - perSide;
      const bx = isLeft ? 38.2 : 48.8;
      const bz = -24.5 + row * 3.8;
      const yaw = isLeft ? Math.PI / 2 : -Math.PI / 2;

      expoBooths.push({
        id: `expo-${i + 1}`,
        projectId: project?.id ?? null,
        studentId: project?.studentId ?? null,
        studentName: project?.authorName ?? `Gian hàng #${i + 1}`,
        projectName: project?.name ?? "Sẵn sàng đón sản phẩm mới",
        coverImageUrl: project?.image_urls[0] ?? null,
        x: bx,
        z: bz,
        yaw,
      });
      colliders.push({
        id: `city-expo-${i + 1}`,
        minX: bx - 1.0,
        maxX: bx + 1.0,
        minZ: bz - 0.72,
        maxZ: bz + 0.72,
      });
    }

    // 4) KHU TÂY-NAM: CÔNG VIÊN THÀNH PHỐ, HỒ CÁ KOI, CẮM TRẠI GUITAR & PHOTO BOOTH
    colliders.push(
      {
        id: "city-icecream-cart",
        minX: CITY_LANDMARKS.iceCream.x - 1.2,
        maxX: CITY_LANDMARKS.iceCream.x + 1.2,
        minZ: CITY_LANDMARKS.iceCream.z - 0.85,
        maxZ: CITY_LANDMARKS.iceCream.z + 0.85,
      },
      {
        id: "city-glamping-tent",
        minX: -48.6,
        maxX: -44.6,
        minZ: 12.6,
        maxZ: 16.4,
      },
      {
        id: "city-koi-left",
        minX: CITY_LANDMARKS.koiPond.x - 3.6,
        maxX: CITY_LANDMARKS.koiPond.x - 1.15,
        minZ: CITY_LANDMARKS.koiPond.z - 2.1,
        maxZ: CITY_LANDMARKS.koiPond.z + 2.1,
      },
      {
        id: "city-koi-right",
        minX: CITY_LANDMARKS.koiPond.x + 1.15,
        maxX: CITY_LANDMARKS.koiPond.x + 3.6,
        minZ: CITY_LANDMARKS.koiPond.z - 2.1,
        maxZ: CITY_LANDMARKS.koiPond.z + 2.1,
      }
    );

    seats.push(
      {
        id: "seat-park-picnic-1",
        kind: "sofa",
        label: "Thảm Picnic Đàn Guitar · Chỗ 1",
        x: -42.2,
        y: 0,
        z: 14.8,
        yaw: 0.45,
      },
      {
        id: "seat-park-picnic-2",
        kind: "sofa",
        label: "Thảm Picnic Đàn Guitar · Chỗ 2",
        x: -40.6,
        y: 0,
        z: 14.8,
        yaw: -0.45,
      },
      {
        id: "seat-park-picnic-3",
        kind: "sofa",
        label: "Thảm Picnic Đàn Guitar · Chỗ 3",
        x: -42.2,
        y: 0,
        z: 16.2,
        yaw: 2.6,
      },
      {
        id: "seat-park-picnic-4",
        kind: "sofa",
        label: "Thảm Picnic Đàn Guitar · Chỗ 4",
        x: -40.6,
        y: 0,
        z: 16.2,
        yaw: -2.6,
      },
      {
        id: "seat-park-swing-1",
        kind: "sofa",
        label: "Xích đu Gỗ Công viên · Ghế 1",
        x: -46.2,
        y: 0.12,
        z: 27.5,
        yaw: Math.PI * 0.5,
      },
      {
        id: "seat-park-swing-2",
        kind: "sofa",
        label: "Xích đu Gỗ Công viên · Ghế 2",
        x: -46.2,
        y: 0.12,
        z: 28.9,
        yaw: Math.PI * 0.5,
      },
      {
        id: "seat-roof-1",
        kind: "sofa",
        label: "Ghế Thiền Hồ Cá Koi #1",
        x: CITY_LANDMARKS.koiPond.x - 4.4,
        y: 0,
        z: CITY_LANDMARKS.koiPond.z,
        yaw: Math.PI / 2,
      },
      {
        id: "seat-roof-2",
        kind: "sofa",
        label: "Ghế Thiền Hồ Cá Koi #2",
        x: CITY_LANDMARKS.koiPond.x + 4.4,
        y: 0,
        z: CITY_LANDMARKS.koiPond.z,
        yaw: -Math.PI / 2,
      }
    );

    const cityBenches: [number, number, number, string][] = [
      [-28.5, 9.8, 0, "Ghế Công viên Đại lộ 1"],
      [-39.0, 9.8, 0, "Ghế Công viên Đại lộ 2"],
      [-38.5, 36.5, Math.PI, "Ghế Công viên Hướng Biển 1"],
      [-30.5, 36.5, Math.PI, "Ghế Công viên Hướng Biển 2"],
    ];
    cityBenches.forEach(([bx, bz, yaw, label], idx) => {
      colliders.push({
        id: `city-bench-${idx + 1}`,
        minX: bx - 1.2,
        maxX: bx + 1.2,
        minZ: bz - 0.45,
        maxZ: bz + 0.45,
      });
      seats.push({
        id: `seat-park-bench-${idx + 1}`,
        kind: "sofa",
        label,
        x: bx,
        y: 0,
        z: bz + (yaw === 0 ? 0.85 : -0.85),
        yaw,
      });
    });

    // 5) KHU NAM TRUNG TÂM: SÂN VẬN ĐỘNG BÓNG ĐÁ 3-5-7 THÀNH PHỐ
    colliders.push({
      id: "city-soccer-board",
      minX: CITY_LANDMARKS.soccerBoard.x - 1.3,
      maxX: CITY_LANDMARKS.soccerBoard.x + 1.3,
      minZ: CITY_LANDMARKS.soccerBoard.z - 0.8,
      maxZ: CITY_LANDMARKS.soccerBoard.z + 0.8,
    });
    [-9.4, -8.0, -6.6, -5.2].forEach((sx, idx) => {
      seats.push({
        id: `seat-soccer-blue-${idx + 1}`,
        kind: "audience",
        label: `Ghế Đội Xanh #${idx + 1}`,
        x: sx,
        y: 0,
        z: 14.6,
        yaw: 0,
      });
    });
    [5.2, 6.6, 8.0, 9.4].forEach((sx, idx) => {
      seats.push({
        id: `seat-soccer-orange-${idx + 1}`,
        kind: "audience",
        label: `Ghế Đội Cam #${idx + 1}`,
        x: sx,
        y: 0,
        z: 14.6,
        yaw: 0,
      });
    });

    // 6) KHU ĐÔNG-NAM BỜ BIỂN: HỒ BƠI RESORT 4 LÀN & QUẦY DỪA TIKI BAR
    colliders.push(
      {
        id: "city-pool-bar",
        minX: CITY_LANDMARKS.poolBar.x - 1.8,
        maxX: CITY_LANDMARKS.poolBar.x + 1.8,
        minZ: CITY_LANDMARKS.poolBar.z - 1.1,
        maxZ: CITY_LANDMARKS.poolBar.z + 1.1,
      },
      {
        id: "city-pool-slide",
        minX: 21.6,
        maxX: 24.0,
        minZ: 12.8,
        maxZ: 15.2,
      }
    );
    const cityLoungers: [number, number, number, string][] = [
      [44.2, 18.5, -Math.PI / 2, "Ghế Tắm Nắng Bờ Biển #1"],
      [44.2, 22.5, -Math.PI / 2, "Ghế Tắm Nắng Bờ Biển #2"],
      [44.2, 26.5, -Math.PI / 2, "Ghế Tắm Nắng Bờ Biển #3"],
      [28.5, 13.5, 0, "Ghế Hồ Bơi Resort #4"],
      [33.0, 13.5, 0, "Ghế Hồ Bơi Resort #5"],
      [37.5, 13.5, 0, "Ghế Hồ Bơi Resort #6"],
    ];
    cityLoungers.forEach(([lx, lz, yaw, label], idx) => {
      seats.push({
        id: `seat-pool-${idx + 1}`,
        kind: "sofa",
        label,
        x: lx,
        y: 0.08,
        z: lz,
        yaw,
      });
    });

    // 7) KHU LIÊN HỢP THỂ THAO PHÍA TÂY (BÓNG RỔ 3x3 · CẦU LÔNG · PICKLEBALL)
    colliders.push(
      {
        id: "city-bball-hoop-n",
        minX: -72.8,
        maxX: -71.2,
        minZ: -32.6,
        maxZ: -31.2,
      },
      {
        id: "city-bball-hoop-s",
        minX: -72.8,
        maxX: -71.2,
        minZ: -8.8,
        maxZ: -7.4,
      },
      {
        id: "city-racquet-net-1",
        minX: -80.2,
        maxX: -73.0,
        minZ: 19.7,
        maxZ: 20.3,
      },
      {
        id: "city-racquet-net-2",
        minX: -71.0,
        maxX: -64.0,
        minZ: 19.7,
        maxZ: 20.3,
      }
    );
    [-23.5, -16.5].forEach((bz, idx) => {
      seats.push({
        id: `seat-bball-${idx + 1}`,
        kind: "audience",
        label: `Khán Đài Sân Bóng Rổ 3x3 · Ghế ${idx + 1}`,
        x: -82.2,
        y: 0.15,
        z: bz,
        yaw: Math.PI / 2,
      });
    });
    [14.0, 26.0].forEach((rz, idx) => {
      seats.push({
        id: `seat-racquet-${idx + 1}`,
        kind: "audience",
        label: `Ghế Nghỉ Sân Cầu Lông & Pickleball #${idx + 1}`,
        x: -82.2,
        y: 0.1,
        z: rz,
        yaw: Math.PI / 2,
      });
    });

    // 8) KHU VUI CHƠI CARNIVAL PHÍA BẮC (VÒNG QUAY NGỰA GỖ · XE ĐIỆN ĐỤNG · BẠT NHÚN)
    colliders.push(
      {
        id: "city-carousel-core",
        minX: -27.4,
        maxX: -18.6,
        minZ: -60.4,
        maxZ: -51.6,
      },
      {
        id: "col-carnival-booth",
        minX: CITY_LANDMARKS.carnivalHub.x - 1.3,
        maxX: CITY_LANDMARKS.carnivalHub.x + 1.3,
        minZ: CITY_LANDMARKS.carnivalHub.z - 0.6,
        maxZ: CITY_LANDMARKS.carnivalHub.z + 0.6,
      },
      {
        id: "col-bumper-car-1",
        minX: -5.45,
        maxX: -3.75,
        minZ: -59.65,
        maxZ: -57.95,
      },
      {
        id: "col-bumper-car-2",
        minX: 3.95,
        maxX: 5.65,
        minZ: -54.25,
        maxZ: -52.55,
      }
    );
    [-13.5, 11.5].forEach((cx, idx) => {
      seats.push({
        id: `seat-carnival-${idx + 1}`,
        kind: "sofa",
        label: `Ghế Thư Giãn Khu Vui Chơi Carnival #${idx + 1}`,
        x: cx,
        y: 0,
        z: -50.2,
        yaw: 0,
      });
    });

    // 9) KHU GO-KART & SKATEPARK PHÍA ĐÔNG + BÓNG CHUYỀN BÃI BIỂN & PHỐ ĐÊM ẨM THỰC PHÍA ĐÔNG-NAM
    colliders.push(
      {
        id: "city-kart-island",
        minX: 67.5,
        maxX: 76.5,
        minZ: -26.5,
        maxZ: -15.5,
      },
      {
        id: "city-beach-volley-net",
        minX: 63.0,
        maxX: 79.0,
        minZ: 33.7,
        maxZ: 34.3,
      },
      {
        id: "city-observatory-dome",
        minX: -70.3,
        maxX: -61.7,
        minZ: 50.2,
        maxZ: 58.8,
      },
      {
        id: "city-photobooth-wall",
        minX: CITY_LANDMARKS.photoBooth.x - 3.2,
        maxX: CITY_LANDMARKS.photoBooth.x + 3.2,
        minZ: CITY_LANDMARKS.photoBooth.z - 1.75,
        maxZ: CITY_LANDMARKS.photoBooth.z - 1.25,
      },
      // Thành sân Xe Điện Đụng (chừa cổng Nam rộng 4.4m tại x ∈ [-2.2..2.2], z = -50.4)
      { id: "city-bumper-north", minX: -7.95, maxX: 7.95, minZ: -61.9, maxZ: -61.3 },
      { id: "city-bumper-west", minX: -8.0, maxX: -7.45, minZ: -61.8, maxZ: -50.2 },
      { id: "city-bumper-east", minX: 7.45, maxX: 8.0, minZ: -61.8, maxZ: -50.2 },
      { id: "city-bumper-south-l", minX: -7.95, maxX: -2.2, minZ: -50.7, maxZ: -50.1 },
      { id: "city-bumper-south-r", minX: 2.2, maxX: 7.95, minZ: -50.7, maxZ: -50.1 },
      {
        id: "city-campfire-pit",
        minX: -37.2,
        maxX: -34.8,
        minZ: 52.8,
        maxZ: 55.2,
      }
    );
    [28.0, 39.0].forEach((mx, idx) => {
      seats.push({
        id: `seat-market-${idx + 1}`,
        kind: "sofa",
        label: `Bàn Phố Đêm Ẩm Thực Ven Biển #${idx + 1}`,
        x: mx,
        y: 0,
        z: 55.5,
        yaw: Math.PI,
      });
    });
    [
      [-39.2, 54.0, Math.PI / 2],
      [-32.8, 54.0, -Math.PI / 2],
      [-36.0, 57.2, Math.PI],
    ].forEach(([lx, lz, lyaw], idx) => {
      seats.push({
        id: `seat-campfire-${idx + 1}`,
        kind: "sofa",
        label: `Ghế Khúc Gỗ Quây Quần Lửa Trại #${idx + 1}`,
        x: lx,
        y: 0.05,
        z: lz,
        yaw: lyaw,
      });
    });

    // Bàn ghế đẩu vỉa hè & bàn ăn ngoài trời dọc 4 Con Phố Mới (ngồi ăn cùng nhóm bạn!)
    [
      { x: 30.5, z: 73.2, yaw: 0, label: "Bàn Phố Ẩm Thực #1" },
      { x: 40.2, z: 73.2, yaw: 0, label: "Bàn Phố Ẩm Thực #2" },
      { x: 50.0, z: 73.2, yaw: 0, label: "Bàn Phố Ẩm Thực #3" },
      { x: -94.3, z: -17.0, yaw: -Math.PI / 2, label: "Ghế Phố Hàng Rong #1" },
      { x: -94.3, z: 23.5, yaw: -Math.PI / 2, label: "Ghế Phố Hàng Rong #2" },
      { x: 93.5, z: -17.0, yaw: Math.PI / 2, label: "Ghế Phố Đèn Lồng" },
      { x: -38.0, z: -74.0, yaw: Math.PI, label: "Bàn Phố Xe Đồ Ăn #1" },
      { x: 32.0, z: -74.0, yaw: Math.PI, label: "Bàn Phố Xe Đồ Ăn #2" },
    ].forEach((fs, idx) => {
      seats.push({
        id: `seat-food-${idx + 1}`,
        kind: "sofa",
        label: fs.label,
        x: fs.x,
        y: 0,
        z: fs.z,
        yaw: fs.yaw,
      });
    });

    // 8) BỜ RÀO TƯỜNG KHUÔN VIÊN, TRUNG TÂM THƯƠNG MẠI 2 TẦNG, TÒA CAO ỐC 3 TẦNG, CỬA HÀNG 24/7 & CÁC TIỆM ĐỒ ĂN
    colliders.push(
      ...CITY_PERIMETER_FENCE_COLLIDERS,
      ...GROUND_FLOOR_NEW_BUILDING_COLLIDERS,
      // 4 Cửa tiệm Phố Đêm Ven Biển (x = 26, 31.5, 37, 42.5, z = 50.2)
      ...[26.0, 31.5, 37.0, 42.5].map((sx, idx) => ({
        id: `col-night-stall-${idx + 1}`,
        minX: sx - 1.75,
        maxX: sx + 1.75,
        minZ: 49.35,
        maxZ: 51.05,
      })),
      // 13 Cửa tiệm Đồ ăn & Xe Food-Truck dọc 4 Tuyến Phố Mới (đứng trước quầy để mua, không đi xuyên quầy!)
      ...CITY_FOOD_STALLS.map((stall) => {
        const isEW = Math.abs(Math.cos(stall.yaw)) > 0.5;
        const halfW = stall.style === "food_truck" ? 2.8 : 1.95;
        const halfD = stall.style === "food_truck" ? 1.35 : 1.05;
        return {
          id: `col-${stall.id}`,
          minX: stall.x - (isEW ? halfW : halfD),
          maxX: stall.x + (isEW ? halfW : halfD),
          minZ: stall.z - (isEW ? halfD : halfW),
          maxZ: stall.z + (isEW ? halfD : halfW),
        };
      }),
      // 9) PHƯƠNG TIỆN ĐỖ TẠI GA / BÃI ĐÁP (Tàu Điện Ga Bắc, Trực Thăng Helipad, Đĩa Bay UFO)
      {
        id: "col-parked-metro-train",
        minX: -16.05,
        maxX: -12.15,
        minZ: -46.08,
        maxZ: -44.32,
      },
      {
        id: "col-parked-mini-copter",
        minX: -78.35,
        maxX: -76.65,
        minZ: 52.6,
        maxZ: 55.4,
      },
      {
        id: "col-parked-hover-ufo",
        minX: -78.7,
        maxX: -76.3,
        minZ: 45.8,
        maxZ: 48.2,
      },
      // 10) CHỢ CÁ & SHOP 20 CẦN CÂU BẾN CẢNG NAM + SÂN KHẤU NHẠC + CÁC TRẠM TƯƠNG TÁC THỂ THAO
      {
        id: "col-harbor-tackle-shop",
        minX: HARBOR_TACKLE_SHOP_POS.x - 1.85,
        maxX: HARBOR_TACKLE_SHOP_POS.x + 1.85,
        minZ: HARBOR_TACKLE_SHOP_POS.z - 1.25,
        maxZ: HARBOR_TACKLE_SHOP_POS.z + 1.25,
      },
      {
        id: "col-jam-speaker-l",
        minX: JAM_STAGE_CENTER.x - 5.2,
        maxX: JAM_STAGE_CENTER.x - 4.2,
        minZ: JAM_STAGE_CENTER.z - 2.15,
        maxZ: JAM_STAGE_CENTER.z - 0.8,
      },
      {
        id: "col-jam-speaker-r",
        minX: JAM_STAGE_CENTER.x + 4.2,
        maxX: JAM_STAGE_CENTER.x + 5.2,
        minZ: JAM_STAGE_CENTER.z - 2.15,
        maxZ: JAM_STAGE_CENTER.z - 0.8,
      },
      {
        id: "col-bball-board",
        minX: CITY_LANDMARKS.basketballBoard.x - 0.45,
        maxX: CITY_LANDMARKS.basketballBoard.x + 0.45,
        minZ: CITY_LANDMARKS.basketballBoard.z - 0.9,
        maxZ: CITY_LANDMARKS.basketballBoard.z + 0.9,
      },
      {
        id: "col-bball-bleachers",
        minX: -83.85,
        maxX: -82.68,
        minZ: -27.0,
        maxZ: -13.0,
      },
      {
        id: "col-racquet-board",
        minX: CITY_LANDMARKS.racquetBoard.x - 0.45,
        maxX: CITY_LANDMARKS.racquetBoard.x + 0.45,
        minZ: CITY_LANDMARKS.racquetBoard.z - 0.9,
        maxZ: CITY_LANDMARKS.racquetBoard.z + 0.9,
      },
      {
        id: "col-kart-board",
        minX: CITY_LANDMARKS.kartHub.x - 0.55,
        maxX: CITY_LANDMARKS.kartHub.x + 0.55,
        minZ: CITY_LANDMARKS.kartHub.z - 1.0,
        maxZ: CITY_LANDMARKS.kartHub.z + 1.0,
      },
      { id: "col-kart-gate-l", minX: 62.1, maxX: 62.5, minZ: -14.22, maxZ: -13.78 },
      { id: "col-kart-gate-r", minX: 66.5, maxX: 66.9, minZ: -14.22, maxZ: -13.78 },
      { id: "col-skate-ramp-w", minX: 62.3, maxX: 66.1, minZ: 8.8, maxZ: 19.2 },
      { id: "col-skate-ramp-e", minX: 75.9, maxX: 79.7, minZ: 8.8, maxZ: 19.2 },
      {
        id: "col-volley-board",
        minX: CITY_LANDMARKS.beachVolleyballBoard.x - 0.5,
        maxX: CITY_LANDMARKS.beachVolleyballBoard.x + 0.5,
        minZ: CITY_LANDMARKS.beachVolleyballBoard.z - 0.85,
        maxZ: CITY_LANDMARKS.beachVolleyballBoard.z + 0.85,
      },
      {
        id: "col-observatory-pedestal",
        minX: CITY_LANDMARKS.observatoryDome.x - 0.65,
        maxX: CITY_LANDMARKS.observatoryDome.x + 0.65,
        minZ: CITY_LANDMARKS.observatoryDome.z - 0.65,
        maxZ: CITY_LANDMARKS.observatoryDome.z + 0.65,
      },
      // Khung thành & Băng ghế kỹ thuật Sân Bóng Đá + Trụ Xích đu Công viên
      { id: "col-soccer-goal-l", minX: -14.7, maxX: -13.3, minZ: 23.6, maxZ: 28.4 },
      { id: "col-soccer-goal-r", minX: 13.3, maxX: 14.7, minZ: 23.6, maxZ: 28.4 },
      { id: "col-soccer-dugout-l", minX: -11.1, maxX: -6.1, minZ: 13.7, maxZ: 14.08 },
      { id: "col-soccer-dugout-r", minX: 4.8, maxX: 9.8, minZ: 13.7, maxZ: 14.08 },
      { id: "col-swing-pole-n", minX: -46.45, maxX: -45.95, minZ: 26.65, maxZ: 27.05 },
      { id: "col-swing-pole-s", minX: -46.45, maxX: -45.95, minZ: 29.35, maxZ: 29.75 },
      // Nội thất chi tiết Tòa Học Viện (Tủ Locker, Cây nước, Thùng rác, Chậu cây cổng, Trụ cứu hỏa, Hộp thư)
      { id: "col-acad-lockers", minX: -11.8, maxX: -11.1, minZ: -32.1, maxZ: -28.3 },
      { id: "col-acad-water", minX: -11.85, maxX: -11.25, minZ: -11.5, maxZ: -10.9 },
      { id: "col-acad-bins", minX: -13.42, maxX: -11.88, minZ: -9.68, maxZ: -9.22 },
      { id: "col-acad-pot-l", minX: -26.68, maxX: -25.92, minZ: -8.48, maxZ: -7.72 },
      { id: "col-acad-pot-r", minX: -22.08, maxX: -21.32, minZ: -8.48, maxZ: -7.72 },
      { id: "col-acad-gate-pillar-l", minX: -28.65, maxX: -27.75, minZ: -7.35, maxZ: -6.45 },
      { id: "col-acad-gate-pillar-r", minX: -20.25, maxX: -19.35, minZ: -7.35, maxZ: -6.45 },
      ...[
        [-10.2, -5.8],
        [10.2, 5.8],
        [43.2, -39.5],
        [-55.2, -39.5],
      ].map(([hx, hz], hi) => ({
        id: `col-hydrant-${hi + 1}`,
        minX: hx - 0.24,
        maxX: hx + 0.24,
        minZ: hz - 0.24,
        maxZ: hz + 0.24,
      })),
      ...[
        [-19.2, -6.1],
        [59.5, -39.5],
      ].map(([mx, mz], mi) => ({
        id: `col-postbox-${mi + 1}`,
        minX: mx - 0.28,
        maxX: mx + 0.28,
        minZ: mz - 0.28,
        maxZ: mz + 0.28,
      })),
      // 3 Nhà chờ Xe Buýt Đô Thị (vách kính & ghế gỗ phía sau mái chờ)
      ...CITY_BUS_STOPS.map((stop) => ({
        id: `col-${stop.id}`,
        minX: stop.x - 1.45,
        maxX: stop.x + 1.45,
        minZ: stop.z < 0 ? stop.z - 0.55 : stop.z + 0.08,
        maxZ: stop.z < 0 ? stop.z - 0.08 : stop.z + 0.55,
      })),
      // 11) CÔNG TRÌNH BỜ BIỂN: Hải Đăng Mũi Đông-Bắc, 6 Cột Chòi Hoàng Hôn, Chòi Cứu Hộ, Lâu Đài Cát, Giá Ván Lướt, Dù Bãi Biển & Ghế Ven Biển
      {
        id: "col-coast-lighthouse",
        minX: 106.4,
        maxX: 112.6,
        minZ: -87.6,
        maxZ: -81.4,
      },
      ...Array.from({ length: 6 }, (_, ci) => {
        const ang = (ci / 6) * Math.PI * 2;
        const cx = 108.5 + Math.cos(ang) * 3.1;
        const cz = 83.5 + Math.sin(ang) * 3.1;
        return {
          id: `col-gazebo-col-${ci + 1}`,
          minX: cx - 0.24,
          maxX: cx + 0.24,
          minZ: cz - 0.24,
          maxZ: cz + 0.24,
        };
      }),
      { id: "col-beach-lifeguard", minX: 12.05, maxX: 14.35, minZ: 82.65, maxZ: 84.95 },
      { id: "col-beach-sandcastle", minX: 6.15, maxX: 8.85, minZ: 85.85, maxZ: 88.55 },
      { id: "col-beach-surfboards", minX: -14.5, maxX: -11.1, minZ: 85.8, maxZ: 86.6 },
      ...[
        [-9.5, 80.5],
        [-2.0, 79.8],
        [5.5, 80.5],
      ].map(([ux, uz], ui) => ({
        id: `col-beach-umbrella-${ui + 1}`,
        minX: ux - 1.35,
        maxX: ux + 1.35,
        minZ: uz - 0.85,
        maxZ: uz + 0.95,
      })),
      ...[
        [-74, 90.2, true],
        [-36, 90.2, true],
        [34, 90.2, true],
        [80, 90.2, true],
        [-114.3, -38, false],
        [-114.3, 42, false],
        [114.4, -38, false],
        [114.4, 62, false],
      ].map(([bx, bz, isEW], bi) => ({
        id: `col-coastal-bench-${bi + 1}`,
        minX: (bx as number) - (isEW ? 1.05 : 0.32),
        maxX: (bx as number) + (isEW ? 1.05 : 0.32),
        minZ: (bz as number) - (isEW ? 0.32 : 1.05),
        maxZ: (bz as number) + (isEW ? 0.32 : 1.05),
      })),
      // 12) CÂY XANH, RẶNG DỪA, CỘT BIỂN CHỈ ĐƯỜNG, TRỤ CỔNG CHÀO PHỐ & BÀN ĂN VỈA HÈ
      ...[
        [-44, -6.4],
        [-13.5, -6.4],
        [14.5, -6.4],
        [-48, 8.8],
        [-18, 8.8],
        [-49, 38],
        [-17, 38],
        [54, 48.5],
        [76, 48.5],
        [21.2, 37.5],
        [29.5, 38.2],
        [48.2, 37.2],
        [48.5, 12.0],
        [-23.5, 87.5],
        [19.5, 87.8],
        [-56.0, 89.0],
        [-88.0, 89.2],
        [52.5, 89.0],
        [94.5, 88.8],
        [114.2, 62.0],
        [114.2, -58.0],
        [-114.2, 58.0],
        [-114.2, -60.0],
        [-76.0, -89.2],
        [-38.0, -89.4],
        [38.0, -89.4],
        [78.0, -89.2],
        [90.2, -46],
        [100.2, -36],
        [90.2, -16],
        [100.2, 34],
        [90.2, 48],
      ].map(([tx, tz], ti) => ({
        id: `col-tree-${ti + 1}`,
        minX: tx - 0.28,
        maxX: tx + 0.28,
        minZ: tz - 0.28,
        maxZ: tz + 0.28,
      })),
      ...CITY_STREET_SIGNPOSTS.map((sp) => ({
        id: `col-${sp.id}`,
        minX: sp.x - 0.24,
        maxX: sp.x + 0.24,
        minZ: sp.z - 0.24,
        maxZ: sp.z + 0.24,
      })),
      ...[
        [18.5, 68.3],
        [18.5, 78.7],
        [-100.2, 7.5],
        [-89.8, 7.5],
        [89.8, -7.5],
        [100.2, -7.5],
        [-12.0, -79.2],
        [-12.0, -68.8],
      ].map(([px, pz], pi) => ({
        id: `col-arch-pillar-${pi + 1}`,
        minX: px - 0.45,
        maxX: px + 0.45,
        minZ: pz - 0.45,
        maxZ: pz + 0.45,
      })),
      ...[
        [30.5, 72.0],
        [40.2, 72.0],
        [50.0, 72.0],
        [69.5, 72.0],
        [-93.2, -17.0],
        [-93.2, 23.5],
      ].map(([tx, tz], ti) => ({
        id: `col-sidewalk-table-${ti + 1}`,
        minX: tx - 0.54,
        maxX: tx + 0.54,
        minZ: tz - 0.54,
        maxZ: tz + 0.54,
      })),
      ...[-38.0, -58.0, 32.0, 52.0].map((tx, ti) => ({
        id: `col-north-picnic-${ti + 1}`,
        minX: tx - 0.85,
        maxX: tx + 0.85,
        minZ: -73.3,
        maxZ: -72.3,
      })),
      // 13) CỘT CỜ, CỘT MỐC, HẢI ĐĂNG, NHÀ GIÀN DK1 & CHÙA TRÊN 6 QUẦN ĐẢO VIỆT NAM
      ...VIETNAM_SEA_ARCHIPELAGOS.flatMap((arch) => {
        const items: AABB[] = [
          {
            id: `col-arch-flag-${arch.id}`,
            minX: arch.x - 1.9 - 0.65,
            maxX: arch.x - 1.9 + 0.65,
            minZ: arch.z - 0.6 - 0.65,
            maxZ: arch.z - 0.6 + 0.65,
          },
          {
            id: `col-arch-monument-${arch.id}`,
            minX: arch.x + 1.7 - 0.8,
            maxX: arch.x + 1.7 + 0.8,
            minZ: arch.z - 0.6 - 0.65,
            maxZ: arch.z - 0.6 + 0.65,
          },
        ];
        if (arch.id === "nha_gian_dk1") {
          items.push({
            id: "col-dk1-cabin",
            minX: arch.x - 4.2,
            maxX: arch.x + 4.2,
            minZ: arch.z + 2.2 - 2.8,
            maxZ: arch.z + 2.2 + 2.8,
          });
        }
        if (arch.id === "hoang_sa") {
          items.push(
            {
              id: "col-hs-lighthouse",
              minX: arch.x + 5.8 - 1.35,
              maxX: arch.x + 5.8 + 1.35,
              minZ: arch.z - 4.6 - 1.35,
              maxZ: arch.z - 4.6 + 1.35,
            },
            {
              id: "col-hs-weather-station",
              minX: arch.x + 4.5 - 1.8,
              maxX: arch.x + 4.5 + 1.8,
              minZ: arch.z + 5.2 - 1.6,
              maxZ: arch.z + 5.2 + 1.6,
            }
          );
        }
        if (arch.id === "truong_sa") {
          items.push(
            {
              id: "col-ts-lighthouse",
              minX: arch.x + 6.4 - 1.35,
              maxX: arch.x + 6.4 + 1.35,
              minZ: arch.z - 5.0 - 1.35,
              maxZ: arch.z - 5.0 + 1.35,
            },
            {
              id: "col-ts-pagoda",
              minX: arch.x + 4.2 - 2.0,
              maxX: arch.x + 4.2 + 2.0,
              minZ: arch.z + 5.4 - 1.8,
              maxZ: arch.z + 5.4 + 1.8,
            }
          );
        }
        return items;
      })
    );
    seats.push(
      ...MULTI_FLOOR_BUILDING_SEATS,
      {
        id: "seat-bakery-1",
        kind: "sofa",
        label: "Bàn Trà Chiều Tiệm Bánh Pháp #1",
        x: -15.8,
        y: 0,
        z: 66.2,
        yaw: 0,
      },
      {
        id: "seat-bakery-2",
        kind: "sofa",
        label: "Bàn Trà Chiều Tiệm Bánh Pháp #2",
        x: -11.8,
        y: 0,
        z: 66.2,
        yaw: 0,
      }
    );

    return { zone, bounds, desks, seats, expoBooths, colliders };
  }

  if (zone === "classroom") {
    // Bàn giáo viên gọn bên trái bục giảng + 3 đồ vật tương tác áp sát tường bên
    colliders.push(
      {
        id: "teacher-desk",
        minX: -6.8,
        maxX: -3.8,
        minZ: -8.6,
        maxZ: -7.1,
      },
      {
        id: "classroom-vending",
        minX: CLASSROOM_VENDING_POS.x - 0.5,
        maxX: CLASSROOM_VENDING_POS.x + 0.55,
        minZ: CLASSROOM_VENDING_POS.z - 0.72,
        maxZ: CLASSROOM_VENDING_POS.z + 0.72,
      },
      {
        id: "classroom-bookshelf",
        minX: CLASSROOM_BOOKSHELF_POS.x - 0.42,
        maxX: CLASSROOM_BOOKSHELF_POS.x + 0.48,
        minZ: CLASSROOM_BOOKSHELF_POS.z - 1.05,
        maxZ: CLASSROOM_BOOKSHELF_POS.z + 1.05,
      },
      {
        id: "classroom-jukebox",
        minX: CLASSROOM_JUKEBOX_POS.x - 0.42,
        maxX: CLASSROOM_JUKEBOX_POS.x + 0.42,
        minZ: CLASSROOM_JUKEBOX_POS.z - 0.65,
        maxZ: CLASSROOM_JUKEBOX_POS.z + 0.65,
      }
    );
    seats.push({
      id: "seat-teacher",
      kind: "podium",
      label: "Bàn Thầy giáo",
      x: -5.3,
      y: 0.3,
      z: -8.9,
      yaw: 0,
    });

    // Dãy bàn máy tính học viên: tối thiểu 16 máy (đủ rộng cho lớp tối đa 14 bạn + 2 máy dự phòng, lên tối đa 20 máy),
    // chia 2 cánh đối xứng với hành lang trung tâm rộng cực thoáng, mỗi máy 1 game/màn hình riêng!
    const deskCount = Math.max(
      16,
      Math.min(20, Math.ceil(Math.max(studentCount, 16) / 4) * 4)
    );
    const colXs = [-7.8, -4.4, 4.4, 7.8];
    const rows = Math.ceil(deskCount / 4);
    const startZ = rows <= 4 ? -3.4 : -3.5;
    const rowSpacing = rows <= 4 ? 2.8 : 2.42;

    let idx = 0;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        if (idx >= deskCount) break;
        const x = colXs[c];
        const z = startZ + r * rowSpacing;
        const deskNumber = idx + 1;
        const station = getDeskStationByIndex(idx);
        const seatId = `seat-desk-${deskNumber}`;
        desks.push({
          id: `desk-${deskNumber}`,
          deskNumber,
          stationId: station.id,
          x,
          z,
          seatId,
        });
        seats.push({
          id: seatId,
          kind: "desk",
          label: `Bàn ${deskNumber} · ${station.emoji} ${station.shortName}`,
          x,
          y: 0,
          z: z + 0.95,
          yaw: Math.PI,
          deskX: x,
          deskZ: z,
        });
        colliders.push({
          id: `collider-desk-${deskNumber}`,
          minX: x - 1.0,
          maxX: x + 1.0,
          minZ: z - 0.45,
          maxZ: z + 0.45,
        });
        idx += 1;
      }
    }
    return { zone, bounds, desks, seats, expoBooths, colliders };
  }

  if (zone === "arcade") {
    // Đài Bảng Vàng Kỷ Lục 24 Game ở chính bắc + 8 Máy Game Arcade chuyên biệt
    colliders.push({
      id: "arcade-hall-of-fame",
      minX: ARCADE_HALL_POS.x - 1.5,
      maxX: ARCADE_HALL_POS.x + 1.5,
      minZ: ARCADE_HALL_POS.z - 1.4,
      maxZ: ARCADE_HALL_POS.z + 1.4,
    });

    for (const m of ARCADE_MACHINES) {
      colliders.push({
        id: `collider-arcade-${m.id}`,
        minX: m.pos.x - 1.05,
        maxX: m.pos.x + 1.05,
        minZ: m.pos.z - 1.15,
        maxZ: m.pos.z + 0.95,
      });
      seats.push({
        id: m.seatId,
        kind: "audience",
        label: `Máy Arcade #${m.machineNumber} · ${m.emoji} ${m.shortName}`,
        x: m.pos.x + (m.pos.seatOffsetX ?? 0),
        y: 0,
        z: m.pos.z + m.pos.seatOffsetZ,
        yaw: Math.PI,
      });
    }
    return { zone, bounds, desks, seats, expoBooths, colliders };
  }

  if (zone === "walking_park") {
    // Đài phun nước trung tâm + Xe kem mát lạnh + Xích đu đôi + Thảm Picnic + 4 ghế công viên
    colliders.push(
      {
        id: "park-fountain",
        minX: PARK_FOUNTAIN_POS.x - 2.1,
        maxX: PARK_FOUNTAIN_POS.x + 2.1,
        minZ: PARK_FOUNTAIN_POS.z - 2.1,
        maxZ: PARK_FOUNTAIN_POS.z + 2.1,
      },
      {
        id: "park-icecream",
        minX: PARK_ICECREAM_POS.x - 1.3,
        maxX: PARK_ICECREAM_POS.x + 1.3,
        minZ: PARK_ICECREAM_POS.z - 0.9,
        maxZ: PARK_ICECREAM_POS.z + 0.9,
      },
      {
        id: "park-tent",
        minX: -13.6,
        maxX: -10.4,
        minZ: -8.6,
        maxZ: -5.8,
      }
    );

    // Xích đu gỗ đôi công viên
    seats.push(
      {
        id: "seat-park-swing-1",
        kind: "sofa",
        label: "Xích đu Gỗ Công viên · Ghế 1",
        x: -11.4,
        y: 0.12,
        z: 4.8,
        yaw: Math.PI * 0.75,
      },
      {
        id: "seat-park-swing-2",
        kind: "sofa",
        label: "Xích đu Gỗ Công viên · Ghế 2",
        x: -10.2,
        y: 0.12,
        z: 4.8,
        yaw: Math.PI * 0.75,
      },
      {
        id: "seat-park-picnic-1",
        kind: "sofa",
        label: "Thảm Picnic Đàn Guitar · Chỗ 1",
        x: -8.6,
        y: 0,
        z: -6.35,
        yaw: 0.45,
      },
      {
        id: "seat-park-picnic-2",
        kind: "sofa",
        label: "Thảm Picnic Đàn Guitar · Chỗ 2",
        x: -7.2,
        y: 0,
        z: -6.35,
        yaw: -0.45,
      },
      {
        id: "seat-park-picnic-3",
        kind: "sofa",
        label: "Thảm Picnic Đàn Guitar · Chỗ 3",
        x: -8.6,
        y: 0,
        z: -5.25,
        yaw: 2.6,
      },
      {
        id: "seat-park-picnic-4",
        kind: "sofa",
        label: "Thảm Picnic Đàn Guitar · Chỗ 4",
        x: -7.2,
        y: 0,
        z: -5.25,
        yaw: -2.6,
      }
    );

    const parkBenches: [number, number, number, string][] = [
      [-6.8, -8.8, 0, "Ghế Dạo Bộ Phía Bắc 1"],
      [5.4, -8.8, 0, "Ghế Dạo Bộ Phía Bắc 2"],
      [11.2, 4.6, -Math.PI * 0.75, "Ghế Vườn Hoa Hướng Dương"],
      [5.4, 8.8, Math.PI, "Ghế Dạo Bộ Phía Nam"],
    ];
    parkBenches.forEach(([bx, bz, yaw, label], idx) => {
      colliders.push({
        id: `park-bench-${idx + 1}`,
        minX: bx - 1.25,
        maxX: bx + 1.25,
        minZ: bz - 0.5,
        maxZ: bz + 0.5,
      });
      seats.push({
        id: `seat-park-bench-${idx + 1}`,
        kind: "sofa",
        label,
        x: bx,
        y: 0,
        z: bz + (bz < 0 ? 0.9 : -0.9),
        yaw,
      });
    });

    return { zone, bounds, desks, seats, expoBooths, colliders };
  }

  if (zone === "swimming_pool") {
    // Quầy Dừa tươi Tiki Bar + Tháp cầu trượt nước (Mặt hồ bơi KHÔNG đặt collider để nhảy xuống bơi tự do!)
    colliders.push(
      {
        id: "pool-tiki-bar",
        minX: POOL_BAR_POS.x - 1.8,
        maxX: POOL_BAR_POS.x + 1.8,
        minZ: POOL_BAR_POS.z - 1.1,
        maxZ: POOL_BAR_POS.z + 1.1,
      },
      {
        id: "pool-waterslide-tower",
        minX: -12.6,
        maxX: -10.2,
        minZ: -8.6,
        maxZ: -6.2,
      }
    );

    // 6 Ghế nằm tắm nắng dưới Dù Resort
    const loungers: [number, number, string][] = [
      [8.8, -3.4, "Ghế Tắm Nắng Resort #1"],
      [8.8, 0.2, "Ghế Tắm Nắng Resort #2"],
      [8.8, 3.8, "Ghế Tắm Nắng Resort #3"],
      [-6.4, -8.4, "Ghế Hồ Bơi Hướng Biển #4"],
      [-2.2, -8.4, "Ghế Hồ Bơi Hướng Biển #5"],
      [2.0, -8.4, "Ghế Hồ Bơi Hướng Biển #6"],
    ];
    loungers.forEach(([lx, lz, label], idx) => {
      seats.push({
        id: `seat-pool-${idx + 1}`,
        kind: "sofa",
        label,
        x: lx,
        y: 0.08,
        z: lz,
        yaw: idx < 3 ? -Math.PI / 2 : 0,
      });
    });

    return { zone, bounds, desks, seats, expoBooths, colliders };
  }

  if (zone === "soccer_field") {
    // Bàn Chiến thuật & Sút phạt 3-5-7 + 2 Khu kỹ thuật ghế dự bị Đội Xanh & Đội Cam
    colliders.push({
      id: "soccer-tactics-board",
      minX: SOCCER_BOARD_POS.x - 1.3,
      maxX: SOCCER_BOARD_POS.x + 1.3,
      minZ: SOCCER_BOARD_POS.z - 0.8,
      maxZ: SOCCER_BOARD_POS.z + 0.8,
    });

    const blueXs = [-9.2, -7.8, -6.4, -5.0];
    blueXs.forEach((sx, idx) => {
      seats.push({
        id: `seat-soccer-blue-${idx + 1}`,
        kind: "audience",
        label: `Khu Kỹ Thuật Đội Xanh · Ghế ${idx + 1}`,
        x: sx,
        y: 0,
        z: -11.0,
        yaw: 0,
      });
    });

    const orangeXs = [5.0, 6.4, 7.8, 9.2];
    orangeXs.forEach((sx, idx) => {
      seats.push({
        id: `seat-soccer-orange-${idx + 1}`,
        kind: "audience",
        label: `Khu Kỹ Thuật Đội Cam · Ghế ${idx + 1}`,
        x: sx,
        y: 0,
        z: -11.0,
        yaw: 0,
      });
    });

    return { zone, bounds, desks, seats, expoBooths, colliders };
  }

  if (zone === "library") {
    // Kiosk Quả cầu Tri thức trung tâm + Kệ sách áp sát tường 3 mặt
    colliders.push(
      {
        id: "library-kiosk",
        minX: LIBRARY_KIOSK_POS.x - 1.15,
        maxX: LIBRARY_KIOSK_POS.x + 1.15,
        minZ: LIBRARY_KIOSK_POS.z - 1.15,
        maxZ: LIBRARY_KIOSK_POS.z + 1.15,
      },
      { id: "library-back-shelf", minX: -12.2, maxX: 12.2, minZ: -9.8, maxZ: -8.6 },
      { id: "library-left-shelf", minX: -12.6, maxX: -11.1, minZ: -8.2, maxZ: 6.4 },
      { id: "library-right-shelf", minX: 11.1, maxX: 12.6, minZ: -8.2, maxZ: 6.4 }
    );

    // 4 bàn đọc dài gỗ óc chó có đèn đọc sách xanh cổ điển (8 chỗ tự học)
    const libTables: [number, number][] = [
      [-6.2, -2.5],
      [6.2, -2.5],
      [-6.2, 3.6],
      [6.2, 3.6],
    ];
    libTables.forEach(([tx, tz], tIdx) => {
      colliders.push({
        id: `library-table-${tIdx + 1}`,
        minX: tx - 1.85,
        maxX: tx + 1.85,
        minZ: tz - 0.8,
        maxZ: tz + 0.8,
      });
      seats.push(
        {
          id: `seat-lib-${tIdx * 2 + 1}`,
          kind: "audience",
          label: `Bàn đọc ${tIdx + 1} · Ghế A`,
          x: tx - 0.9,
          y: 0,
          z: tz + 1.25,
          yaw: Math.PI,
        },
        {
          id: `seat-lib-${tIdx * 2 + 2}`,
          kind: "audience",
          label: `Bàn đọc ${tIdx + 1} · Ghế B`,
          x: tx + 0.9,
          y: 0,
          z: tz + 1.25,
          yaw: Math.PI,
        }
      );
    });

    // 2 ghế đọc sách êm ái ở góc thảm trung tâm
    seats.push(
      {
        id: "seat-lib-armchair-1",
        kind: "sofa",
        label: "Ghế đọc sách Êm ái 1",
        x: -1.8,
        y: 0,
        z: 5.2,
        yaw: Math.PI * 0.85,
      },
      {
        id: "seat-lib-armchair-2",
        kind: "sofa",
        label: "Ghế đọc sách Êm ái 2",
        x: 1.8,
        y: 0,
        z: 5.2,
        yaw: -Math.PI * 0.85,
      }
    );
    return { zone, bounds, desks, seats, expoBooths, colliders };
  }

  if (zone === "ai_lab") {
    // Lõi AI Hologram trung tâm + tủ máy chủ hậu cảnh
    colliders.push(
      {
        id: "ai-lab-core",
        minX: AI_LAB_CORE_POS.x - 1.5,
        maxX: AI_LAB_CORE_POS.x + 1.5,
        minZ: AI_LAB_CORE_POS.z - 1.5,
        maxZ: AI_LAB_CORE_POS.z + 1.5,
      },
      { id: "ai-lab-servers", minX: -11.5, maxX: 11.5, minZ: -9.8, maxZ: -8.4 }
    );

    // 4 Trạm thí nghiệm AI & Robotics (8 chỗ ngồi kỹ sư)
    const stations: { x: number; z: number; name: string }[] = [
      { x: -6.8, z: -4.4, name: "Trạm Robot Cánh tay" },
      { x: 6.8, z: -4.4, name: "Trạm Thị giác Máy tính" },
      { x: -6.8, z: 3.4, name: "Trạm Xe Tự lái Mini" },
      { x: 6.8, z: 3.4, name: "Trạm Huấn luyện LLM" },
    ];
    stations.forEach((st, idx) => {
      colliders.push({
        id: `ai-station-${idx + 1}`,
        minX: st.x - 1.9,
        maxX: st.x + 1.9,
        minZ: st.z - 0.85,
        maxZ: st.z + 0.85,
      });
      seats.push(
        {
          id: `seat-lab-${idx * 2 + 1}`,
          kind: "audience",
          label: `${st.name} · Vị trí 1`,
          x: st.x - 0.9,
          y: 0,
          z: st.z + 1.3,
          yaw: Math.PI,
        },
        {
          id: `seat-lab-${idx * 2 + 2}`,
          kind: "audience",
          label: `${st.name} · Vị trí 2`,
          x: st.x + 0.9,
          y: 0,
          z: st.z + 1.3,
          yaw: Math.PI,
        }
      );
    });
    return { zone, bounds, desks, seats, expoBooths, colliders };
  }

  if (zone === "cafe") {
    // Quầy pha chế Espresso & Matcha phía sau
    colliders.push({
      id: "cafe-bar",
      minX: CAFE_BAR_POS.x - 4.2,
      maxX: CAFE_BAR_POS.x + 4.2,
      minZ: CAFE_BAR_POS.z - 1.2,
      maxZ: CAFE_BAR_POS.z + 1.0,
    });

    // 4 Bàn tròn Thảo luận Nhóm (Nhóm 1–4, mỗi bàn 4 chỗ = 16 chỗ ngồi!)
    const tables: [number, number][] = [
      [-5.6, -1.6],
      [5.6, -1.6],
      [-5.6, 4.4],
      [5.6, 4.4],
    ];
    tables.forEach(([tx, tz], gIdx) => {
      colliders.push({
        id: `cafe-table-${gIdx + 1}`,
        minX: tx - 1.2,
        maxX: tx + 1.2,
        minZ: tz - 1.2,
        maxZ: tz + 1.2,
      });
      const offsets: [number, number, number][] = [
        [0, -1.75, 0],
        [0, 1.75, Math.PI],
        [-1.75, 0, Math.PI / 2],
        [1.75, 0, -Math.PI / 2],
      ];
      offsets.forEach(([ox, oz, yaw], sIdx) => {
        seats.push({
          id: `seat-cafe-g${gIdx + 1}-${sIdx + 1}`,
          kind: "sofa",
          label: `Bàn Nhóm ${gIdx + 1} · Ghế ${sIdx + 1}`,
          x: tx + ox,
          y: 0,
          z: tz + oz,
          yaw,
        });
      });
    });
    return { zone, bounds, desks, seats, expoBooths, colliders };
  }

  if (zone === "theater") {
    // Bục thuyết trình trên sân khấu lớn
    seats.push({
      id: "seat-theater-podium",
      kind: "podium",
      label: "Bục Sân khấu Demo Day",
      x: 0,
      y: 0.42,
      z: -7.1,
      yaw: 0,
    });

    // Quầy Bắp rang & Vé Demo Day góc dưới trái
    colliders.push({
      id: "theater-popcorn",
      minX: THEATER_POPCORN_POS.x - 1.2,
      maxX: THEATER_POPCORN_POS.x + 1.2,
      minZ: THEATER_POPCORN_POS.z - 1.0,
      maxZ: THEATER_POPCORN_POS.z + 1.0,
    });

    // 3 Hàng ghế Rạp chiếu phim bậc thang (18 chỗ ngồi khán giả, hành lang giữa mở rộng!)
    const rows: { z: number; y: number }[] = [
      { z: -0.8, y: 0.22 },
      { z: 2.6, y: 0.56 },
      { z: 6.0, y: 0.9 },
    ];
    const seatXs = [-6.5, -4.1, -1.8, 1.8, 4.1, 6.5];
    rows.forEach((row, rIdx) => {
      colliders.push(
        {
          id: `theater-row-l-${rIdx + 1}`,
          minX: -7.5,
          maxX: -1.1,
          minZ: row.z - 0.55,
          maxZ: row.z + 0.55,
        },
        {
          id: `theater-row-r-${rIdx + 1}`,
          minX: 1.1,
          maxX: 7.5,
          minZ: row.z - 0.55,
          maxZ: row.z + 0.55,
        }
      );
      seatXs.forEach((sx, cIdx) => {
        seats.push({
          id: `seat-theater-r${rIdx + 1}-${cIdx + 1}`,
          kind: "audience",
          label: `Hàng ${String.fromCharCode(65 + rIdx)} · Ghế ${cIdx + 1}`,
          x: sx,
          y: row.y,
          z: row.z,
          yaw: Math.PI,
        });
      });
    });
    return { zone, bounds, desks, seats, expoBooths, colliders };
  }

  if (zone === "rooftop") {
    // 2 phần mặt nước Hồ cá Koi hai bên Cầu gỗ cong (giữ cầu ở giữa x: -1.4..1.4 đi qua được!)
    colliders.push(
      {
        id: "rooftop-pond-left",
        minX: -4.5,
        maxX: -1.5,
        minZ: -3.1,
        maxZ: 1.9,
      },
      {
        id: "rooftop-pond-right",
        minX: 1.5,
        maxX: 4.5,
        minZ: -3.1,
        maxZ: 1.9,
      }
    );

    // 4 Ghế băng gỗ sân vườn dưới tán hoa anh đào (8 chỗ ngồi thư giãn)
    const benches: { x: number; z: number; yaw: number; label: string }[] = [
      { x: -8.4, z: -5.2, yaw: 0.6, label: "Ghế Vườn Tây Bắc" },
      { x: 8.4, z: -5.2, yaw: -0.6, label: "Ghế Vườn Đông Bắc" },
      { x: -8.4, z: 5.4, yaw: Math.PI - 0.6, label: "Ghế Vườn Tây Nam" },
      { x: 8.4, z: 5.4, yaw: -Math.PI + 0.6, label: "Ghế Vườn Đông Nam" },
    ];
    benches.forEach((b, idx) => {
      colliders.push({
        id: `rooftop-bench-${idx + 1}`,
        minX: b.x - 1.35,
        maxX: b.x + 1.35,
        minZ: b.z - 0.55,
        maxZ: b.z + 0.55,
      });
      seats.push(
        {
          id: `seat-roof-${idx * 2 + 1}`,
          kind: "sofa",
          label: `${b.label} 1`,
          x: b.x - 0.55,
          y: 0,
          z: b.z + (b.z < 0 ? 0.95 : -0.95),
          yaw: b.yaw,
        },
        {
          id: `seat-roof-${idx * 2 + 2}`,
          kind: "sofa",
          label: `${b.label} 2`,
          x: b.x + 0.55,
          y: 0,
          z: b.z + (b.z < 0 ? 0.95 : -0.95),
          yaw: b.yaw,
        }
      );
    });
    return { zone, bounds, desks, seats, expoBooths, colliders };
  }

  if (zone === "expo") {
    // Sảnh triển lãm rộng rãi: xếp 2 hàng gian hàng hướng mặt vào trục đường trung tâm
    const boothCount = Math.max(6, Math.min(10, projects.length || 6));
    const perSide = Math.ceil(boothCount / 2);
    const stepX = perSide > 1 ? 18.0 / (perSide - 1) : 0;

    for (let i = 0; i < boothCount; i += 1) {
      const project = projects[i] ?? null;
      const isBackRow = i < perSide;
      const col = isBackRow ? i : i - perSide;
      const bx = perSide === 1 ? 0 : -9.0 + col * stepX;
      const bz = isBackRow ? -6.2 : 5.4;
      const yaw = isBackRow ? 0 : Math.PI;

      expoBooths.push({
        id: project ? `expo-${project.id}` : `expo-empty-${i + 1}`,
        projectId: project?.id ?? null,
        studentId: project?.studentId ?? null,
        studentName: project?.authorName ?? `Gian trưng bày ${i + 1}`,
        projectName: project?.name ?? "Sẵn sàng đón sản phẩm mới",
        coverImageUrl: project?.image_urls[0] ?? null,
        x: bx,
        z: bz,
        yaw,
      });

      colliders.push({
        id: `collider-expo-${i + 1}`,
        minX: bx - 1.05,
        maxX: bx + 1.05,
        minZ: bz - 0.75,
        maxZ: bz + 0.75,
      });
    }
    return { zone, bounds, desks, seats, expoBooths, colliders };
  }

  if (zone === "playground") {
    // Quầy trà sữa + 2 Sofa thư giãn góc trên phải (cách xa sân bóng & photo booth)
    colliders.push({
      id: "boba-counter",
      minX: 7.4,
      maxX: 11.4,
      minZ: -7.8,
      maxZ: -5.4,
    });
    colliders.push(
      { id: "sofa-pg-1", minX: 3.4, maxX: 6.4, minZ: -7.8, maxZ: -5.8 },
      { id: "sofa-pg-2", minX: 9.8, maxX: 11.8, minZ: -3.2, maxZ: -0.2 }
    );
    seats.push(
      { id: "seat-sofa-1", kind: "sofa", label: "Sofa Công viên 1", x: 4.3, y: 0, z: -5.2, yaw: 0 },
      { id: "seat-sofa-2", kind: "sofa", label: "Sofa Công viên 2", x: 5.5, y: 0, z: -5.2, yaw: 0 },
      { id: "seat-sofa-3", kind: "sofa", label: "Sofa Trà sữa 1", x: 9.1, y: 0, z: -2.2, yaw: -Math.PI / 2 },
      { id: "seat-sofa-4", kind: "sofa", label: "Sofa Trà sữa 2", x: 9.1, y: 0, z: -1.0, yaw: -Math.PI / 2 }
    );
    return { zone, bounds, desks, seats, expoBooths, colliders };
  }

  // `arena`: Đấu trường Mini-Game 3D TRỐNG SẠCH 100% — không một chiếc bàn nào cản đường!
  return { zone, bounds, desks, seats, expoBooths, colliders };
}

/** Giữ helper tương thích cho các unit test cũ (mặc định tạo khu `classroom`). */
export function buildClassroomLayout(
  studentCount: number,
  projects: ClassroomProjectItem[]
): ClassroomLayout {
  return buildZoneLayout("classroom", studentCount, projects);
}

export function circleIntersectsAABB(
  x: number,
  z: number,
  radius: number,
  box: AABB
): boolean {
  const closestX = Math.max(box.minX, Math.min(x, box.maxX));
  const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
  const dx = x - closestX;
  const dz = z - closestZ;
  return dx * dx + dz * dz < radius * radius;
}

export function sweptCircleIntersectsAABB(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  radius: number,
  box: AABB
): boolean {
  if (circleIntersectsAABB(bx, bz, radius, box)) return true;
  const dist = Math.hypot(bx - ax, bz - az);
  if (dist <= 0.04) return false;
  const samples = Math.min(512, Math.max(2, Math.ceil(dist / 0.1)));
  for (let i = 1; i < samples; i += 1) {
    const t = i / samples;
    if (
      circleIntersectsAABB(
        ax + (bx - ax) * t,
        az + (bz - az) * t,
        radius,
        box
      )
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Tự động đẩy hình tròn bán kính `radius` ra ngoài mép hộp `box` gần nhất nếu vị trí xuất phát
 * lỡ nằm chồng vào vật thể (khi vừa đứng dậy khỏi ghế, xuống xe, hoặc bị xe/NPC ép sát).
 */
export function depenetrateCircleFromColliders(
  x: number,
  z: number,
  radius: number,
  colliders: AABB[]
): { x: number; z: number } {
  let cx = x;
  let cz = z;
  for (let pass = 0; pass < 2; pass += 1) {
    let anyHit = false;
    for (const box of colliders) {
      const closestX = Math.max(box.minX, Math.min(cx, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(cz, box.maxZ));
      const dx = cx - closestX;
      const dz = cz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq >= radius * radius) continue;
      anyHit = true;
      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist + 0.002;
        cx += (dx / dist) * push;
        cz += (dz / dist) * push;
      } else {
        const penLeft = cx - box.minX;
        const penRight = box.maxX - cx;
        const penTop = cz - box.minZ;
        const penBottom = box.maxZ - cz;
        const minPen = Math.min(penLeft, penRight, penTop, penBottom);
        if (minPen === penLeft) cx = box.minX - radius - 0.003;
        else if (minPen === penRight) cx = box.maxX + radius + 0.003;
        else if (minPen === penTop) cz = box.minZ - radius - 0.003;
        else cz = box.maxZ + radius + 0.003;
      }
    }
    if (!anyHit) break;
  }
  return { x: cx, z: cz };
}

/** Giải va chạm AABB tách trục X/Z mượt mà + tự đẩy khỏi vùng chồng lấn + chống xuyên tường mỏng (Swept <= 0.1m) ở mọi tốc độ. */
export function resolveCollision(
  prevX: number,
  prevZ: number,
  nextX: number,
  nextZ: number,
  colliders: AABB[],
  radius: number = PLAYER_RADIUS,
  bounds: ZoneBounds = ROOM_BOUNDS
): { x: number; z: number } {
  const safeStart = depenetrateCircleFromColliders(
    prevX,
    prevZ,
    radius,
    colliders
  );
  const startX = Math.max(
    bounds.minX + radius,
    Math.min(bounds.maxX - radius, safeStart.x)
  );
  const startZ = Math.max(
    bounds.minZ + radius,
    Math.min(bounds.maxZ - radius, safeStart.z)
  );
  const clampedX = Math.max(
    bounds.minX + radius,
    Math.min(bounds.maxX - radius, nextX)
  );
  const clampedZ = Math.max(
    bounds.minZ + radius,
    Math.min(bounds.maxZ - radius, nextZ)
  );

  let finalX = clampedX;
  for (const box of colliders) {
    if (sweptCircleIntersectsAABB(startX, startZ, finalX, startZ, radius, box)) {
      finalX = startX;
      break;
    }
  }

  let finalZ = clampedZ;
  for (const box of colliders) {
    if (sweptCircleIntersectsAABB(finalX, startZ, finalX, finalZ, radius, box)) {
      finalZ = startZ;
      break;
    }
  }

  return { x: finalX, z: finalZ };
}

/** Điểm xuất phát rộng rãi cho từng khu vực & vai trò. */
export function getZoneSpawnPoint(
  zone: RoomZone,
  userId: string,
  role: "teacher" | "student"
): { x: number; z: number; yaw: number } {
  let hash = 0;
  for (let i = 0; i < userId.length; i += 1) {
    hash = (hash * 33 + userId.charCodeAt(i)) >>> 0;
  }
  const spreadX = ((hash % 7) - 3) * 1.1;

  if (zone === "city") {
    if (role === "teacher") {
      return { x: -1.8, z: 5.8, yaw: Math.PI };
    }
    return {
      x: ((hash % 7) - 3) * 1.15,
      z: 5.8 + ((hash >> 3) % 2) * 1.2,
      yaw: Math.PI,
    };
  }

  if (zone === "classroom") {
    if (role === "teacher") return { x: 0, z: -7.1, yaw: 0 };
    return { x: ((hash % 3) - 1) * 1.1, z: 6.4 + ((hash >> 3) % 2) * 1.1, yaw: Math.PI };
  }
  if (zone === "arcade") {
    return { x: ((hash % 3) - 1) * 0.75, z: 7.8, yaw: Math.PI };
  }
  if (zone === "walking_park") {
    return { x: spreadX * 0.8, z: 9.8, yaw: Math.PI };
  }
  if (zone === "swimming_pool") {
    return { x: spreadX * 0.6, z: 8.8, yaw: Math.PI };
  }
  if (zone === "soccer_field") {
    return { x: spreadX * 0.9, z: 10.8, yaw: Math.PI };
  }
  if (zone === "library") {
    return { x: spreadX * 0.6, z: 7.8, yaw: Math.PI };
  }
  if (zone === "ai_lab") {
    return { x: spreadX * 0.6, z: 7.4, yaw: Math.PI };
  }
  if (zone === "cafe") {
    return { x: spreadX * 0.5, z: 8.1, yaw: Math.PI };
  }
  if (zone === "theater") {
    if (role === "teacher") return { x: 0, z: -6.9, yaw: 0 };
    return { x: ((hash % 3) - 1) * 0.35, z: 8.5, yaw: Math.PI };
  }
  if (zone === "rooftop") {
    return { x: spreadX * 0.5, z: 7.4, yaw: Math.PI };
  }
  if (zone === "expo") {
    return { x: spreadX, z: 0.2, yaw: Math.PI };
  }
  if (zone === "playground") {
    return { x: 0.4 + ((hash % 3) - 1) * 1.1, z: 1.5, yaw: Math.PI };
  }
  // Arena spawn around perimeter safely away from center Boss
  const angle = ((hash % 12) / 12) * Math.PI * 2;
  return {
    x: Math.cos(angle) * 6.5,
    z: Math.sin(angle) * 5.2,
    yaw: Math.atan2(-Math.cos(angle), -Math.sin(angle)),
  };
}

export function getInitialSpawnPoint(
  userId: string,
  role: "teacher" | "student"
): { x: number; z: number; yaw: number } {
  return getZoneSpawnPoint("classroom", userId, role);
}

export interface CityInteractableContext {
  openDoors?: Partial<Record<CityDoorId, boolean>>;
  elapsedSec?: number;
  shuttles?: CityShuttleState[];
  grabbables?: GrabbablePropEntity[];
  npcLivePositions?: { id: string; x: number; z: number }[];
}

/** Tìm vật thể gần nhất nhân vật có thể tương tác bằng phím E trong khu vực hiện tại. */
export function findNearestInteractable(
  pos: { x: number; y?: number; z: number },
  layout: ClassroomLayout,
  maxDistance: number = 2.6,
  cityContext?: CityInteractableContext
): InteractableHint | null {
  let best: InteractableHint | null = null;
  const playerY = pos.y ?? 0;

  const consider = (hint: InteractableHint, customMax: number = maxDistance) => {
    if (hint.distance <= customMax && (!best || hint.distance < best.distance)) {
      best = hint;
    }
  };

  for (const booth of layout.expoBooths) {
    if (!booth.projectId || playerY > 2.0) continue;
    const frontZ = booth.z + (booth.yaw === 0 ? 1.5 : -1.5);
    const dist = Math.hypot(pos.x - booth.x, pos.z - frontZ);
    consider({
      kind: "expo",
      id: booth.id,
      projectId: booth.projectId,
      label: `🚀 Xem "${booth.projectName}"`,
      distance: dist,
    });
  }

  for (const seat of layout.seats) {
    if (Math.abs(playerY - seat.y) > 1.8) continue;
    const dist = Math.hypot(pos.x - seat.x, pos.z - seat.z);
    consider({
      kind: "seat",
      id: seat.id,
      label:
        seat.kind === "desk"
          ? `💻 ${seat.label.split(" · ")[0]}`
          : seat.kind === "podium"
            ? "🎤 Bục giảng"
            : "🪑 Ngồi ghế",
      distance: dist,
    });
  }

  if (layout.zone === "city") {
    const cityChecks: {
      kind: InteractableHint["kind"];
      id: string;
      label: string;
      x: number;
      z: number;
    }[] = [
      {
        kind: "park_fountain",
        id: "city-fountain",
        label: "⛲ Ước nguyện",
        x: CITY_LANDMARKS.fountain.x,
        z: CITY_LANDMARKS.fountain.z + 2.7,
      },
      {
        kind: "whiteboard",
        id: "city-whiteboard",
        label: "✏️ Bảng trắng",
        x: CITY_LANDMARKS.whiteboard.x,
        z: CITY_LANDMARKS.whiteboard.z + 1.5,
      },
      {
        kind: "jukebox",
        id: "city-jukebox",
        label: "🎹 Nhạc Lo-Fi",
        x: CITY_LANDMARKS.jukebox.x + 1.1,
        z: CITY_LANDMARKS.jukebox.z,
      },
      {
        kind: "vending",
        id: "city-vending",
        label: "🧃 Mua nước",
        x: CITY_LANDMARKS.vending.x - 1.1,
        z: CITY_LANDMARKS.vending.z,
      },
      {
        kind: "bookshelf",
        id: "city-bookshelf",
        label: "🏆 Kệ sách",
        x: CITY_LANDMARKS.bookshelf.x - 1.1,
        z: CITY_LANDMARKS.bookshelf.z,
      },
      {
        kind: "library_kiosk",
        id: "city-library-kiosk",
        label: "📚 Đố vui Code",
        x: CITY_LANDMARKS.libraryKiosk.x,
        z: CITY_LANDMARKS.libraryKiosk.z + 1.65,
      },
      {
        kind: "ai_core",
        id: "city-ai-core",
        label: "🤖 Ý tưởng AI",
        x: CITY_LANDMARKS.aiCore.x,
        z: CITY_LANDMARKS.aiCore.z + 1.75,
      },
      {
        kind: "arcade_hall",
        id: "city-arcade-hall",
        label: "🏆 Kho 24 Game",
        x: CITY_LANDMARKS.arcadeHall.x,
        z: CITY_LANDMARKS.arcadeHall.z + 1.85,
      },
      {
        kind: "coffee_bar",
        id: "city-cafe-bar",
        label: "☕ Quầy Cafe",
        x: CITY_LANDMARKS.cafeBar.x,
        z: CITY_LANDMARKS.cafeBar.z + 1.65,
      },
      {
        kind: "boba",
        id: "city-boba-bar",
        label: "🧋 Lấy Trà sữa",
        x: CITY_LANDMARKS.bobaBar.x,
        z: CITY_LANDMARKS.bobaBar.z + 1.65,
      },
      {
        kind: "popcorn_stand",
        id: "city-popcorn-stand",
        label: "🍿 Lấy Bắp rang",
        x: CITY_LANDMARKS.popcornStand.x + 1.4,
        z: CITY_LANDMARKS.popcornStand.z,
      },
      {
        kind: "park_icecream",
        id: "city-icecream",
        label: "🍦 Lấy Kem",
        x: CITY_LANDMARKS.iceCream.x,
        z: CITY_LANDMARKS.iceCream.z + 1.6,
      },
      {
        kind: "koi_pond",
        id: "city-koi-pond",
        label: "🐟 Cho cá ăn",
        x: CITY_LANDMARKS.koiPond.x,
        z: CITY_LANDMARKS.koiPond.z + 2.4,
      },
      {
        kind: "photo_booth",
        id: "city-photo-booth",
        label: "📸 Chụp ảnh",
        x: CITY_LANDMARKS.photoBooth.x,
        z: CITY_LANDMARKS.photoBooth.z,
      },
      {
        kind: "soccer_board",
        id: "city-soccer-board",
        label: "⚽ Sân Bóng Đá",
        x: CITY_LANDMARKS.soccerBoard.x,
        z: CITY_LANDMARKS.soccerBoard.z - 1.65,
      },
      {
        kind: "pool_bar",
        id: "city-pool-bar",
        label: "🥥 Lấy Dừa tươi",
        x: CITY_LANDMARKS.poolBar.x,
        z: CITY_LANDMARKS.poolBar.z - 1.75,
      },
      {
        kind: "city_venue",
        id: "basketball_court",
        label: "🏀 Bóng rổ 3x3",
        x: CITY_LANDMARKS.basketballBoard.x + 1.4,
        z: CITY_LANDMARKS.basketballBoard.z,
      },
      {
        kind: "city_venue",
        id: "racquet_court",
        label: "🏸 Cầu lông",
        x: CITY_LANDMARKS.racquetBoard.x + 1.4,
        z: CITY_LANDMARKS.racquetBoard.z,
      },
      {
        kind: "city_venue",
        id: "carnival_hub",
        label: "🎡 Khu Đu Quay",
        x: CITY_LANDMARKS.carnivalHub.x,
        z: CITY_LANDMARKS.carnivalHub.z + 1.6,
      },
      {
        kind: "city_venue",
        id: "kart_circuit",
        label: "🏎️ Đua Go-Kart",
        x: CITY_LANDMARKS.kartHub.x - 1.4,
        z: CITY_LANDMARKS.kartHub.z,
      },
      {
        kind: "city_venue",
        id: "beach_volleyball",
        label: "🏐 Bóng chuyền",
        x: CITY_LANDMARKS.beachVolleyballBoard.x - 1.4,
        z: CITY_LANDMARKS.beachVolleyballBoard.z,
      },
      {
        kind: "city_venue",
        id: "night_market",
        label: "🍢 Phố đêm",
        x: CITY_LANDMARKS.nightMarketStall.x,
        z: CITY_LANDMARKS.nightMarketStall.z - 1.6,
      },
      {
        kind: "city_venue",
        id: "observatory_hub",
        label: "🔭 Kính thiên văn",
        x: CITY_LANDMARKS.observatoryDome.x + 1.6,
        z: CITY_LANDMARKS.observatoryDome.z - 1.2,
      },
      ...CITY_HARBOR_DOCKS.map((dock) => {
        const craft = CITY_FLEET_BY_ID[dock.featuredCraftId];
        return {
          kind: "fleet_craft" as const,
          id: dock.featuredCraftId,
          label: `${craft.emoji} Lái ${craft.shortName}`,
          x: dock.landX,
          z: dock.landZ,
        };
      }),
      {
        kind: "fleet_craft",
        id: "sailboat" as CityFleetCraftId,
        label: "⛵ Lái Thuyền buồm",
        x: 59.5,
        z: 88.5,
      },
      {
        kind: "fleet_craft",
        id: "metro_train" as CityFleetCraftId,
        label: "🚆 Lái Tàu điện",
        x: -14.0,
        z: -45.2,
      },
      {
        kind: "fleet_craft",
        id: "mini_copter" as CityFleetCraftId,
        label: "🚁 Lái Trực thăng",
        x: -77.5,
        z: 54.5,
      },
      {
        kind: "fleet_craft",
        id: "hover_ufo" as CityFleetCraftId,
        label: "🛸 Lái Đĩa bay UFO",
        x: -77.5,
        z: 47.0,
      },
      {
        kind: "fleet_craft",
        id: "f1_kart" as CityFleetCraftId,
        label: "🏁 Lái Xe đua F1",
        x: 64.5,
        z: -14.0,
      },
      ...CITY_FOOD_STALLS.map((stall) => ({
        kind: "street_food_stall" as const,
        id: stall.id,
        label: `${stall.emoji} ${stall.name}`,
        x: stall.x + Math.sin(stall.yaw) * 1.4,
        z: stall.z + Math.cos(stall.yaw) * 1.4,
      })),
    ];

    if (playerY <= 2.0) {
      for (const item of cityChecks) {
        consider({
          kind: item.kind,
          id: item.id,
          label: item.label,
          distance: Math.hypot(pos.x - item.x, pos.z - item.z),
        });
      }
    }

    // Thang máy kính đa tầng (dùng được ở cả Tầng 1, Tầng 2 và Tầng 3 Sân thượng!)
    for (const elev of CITY_BUILDING_ELEVATORS) {
      const dist = Math.hypot(pos.x - elev.x, pos.z - (elev.z + 1.4));
      consider(
        {
          kind: "building_elevator",
          id: elev.id,
          label: "🛗 Thang máy",
          distance: dist,
        },
        3.2
      );
    }

    // Các cửa hàng trong Trung Tâm Thương Mại, Tòa Cao Tầng & Cửa Hàng 24/7 theo đúng tầng hiện tại
    for (const store of CITY_INDOOR_STORES) {
      if (Math.abs(playerY - store.floorY) > 1.9) continue;
      consider(
        {
          kind: "mall_store",
          id: store.id,
          label: `${store.emoji} ${store.name}`,
          distance: Math.hypot(pos.x - store.x, pos.z - store.z),
        },
        3.5
      );
    }

    const openDoors = cityContext?.openDoors;
    for (const door of CITY_DOORS) {
      const isOpen = Boolean(openDoors?.[door.id]);
      consider(
        {
          kind: "city_door",
          id: door.id,
          label: isOpen ? "🚪 Đóng cửa" : "🚪 Mở cửa",
          distance: Math.hypot(pos.x - door.x, pos.z - door.z),
        },
        2.85
      );
    }

    const elapsedSec = cityContext?.elapsedSec ?? 0;
    const liveNpcMap = new Map(
      (cityContext?.npcLivePositions ?? []).map((n) => [n.id, n])
    );
    for (const npc of CITY_NPC_PEDESTRIANS) {
      const livePos = liveNpcMap.get(npc.id);
      const npcPos = livePos ?? computeNpcTransformAtTime(npc, elapsedSec);
      consider(
        {
          kind: "city_npc",
          id: npc.id,
          label: npc.quizzes
            ? `💬 Đố vui ${npc.name}`
            : `👋 Chào ${npc.name}`,
          distance: Math.hypot(pos.x - npcPos.x, pos.z - npcPos.z),
        },
        2.55
      );
    }

    for (const stop of CITY_BUS_STOPS) {
      const frontZ = stop.z + (stop.z < 0 ? 1.1 : -1.1);
      const dist = Math.min(
        Math.hypot(pos.x - stop.x, pos.z - stop.z),
        Math.hypot(pos.x - stop.x, pos.z - frontZ)
      );
      consider(
        {
          kind: "bus_stop",
          id: stop.id,
          label: "🚏 Đi xe buýt",
          distance: dist,
        },
        2.7
      );
    }

    if (cityContext?.shuttles) {
      for (const s of cityContext.shuttles) {
        if (s.speed <= 2.6) {
          const edgeDist = Math.max(
            0.2,
            Math.hypot(pos.x - s.x, pos.z - s.z) - 1.35
          );
          consider(
            {
              kind: "city_shuttle",
              id: s.id,
              label: "🚌 Lên xe điện",
              distance: edgeDist,
            },
            2.3
          );
        }
      }
    }

    if (cityContext?.grabbables) {
      for (const prop of cityContext.grabbables) {
        if (prop.heldByUserId) continue;
        const meta = GRABBABLE_PROP_META[prop.kind];
        consider(
          {
            kind: "grabbable_prop",
            id: prop.id,
            label: `✋ Cầm ${meta.label}`,
            distance: Math.hypot(pos.x - prop.x, pos.z - prop.z),
          },
          2.35
        );
      }
    }
  }

  if (layout.zone === "classroom") {
    const wbDist = Math.hypot(pos.x - WHITEBOARD_POS.x, pos.z - (WHITEBOARD_POS.z + 1.8));
    consider({
      kind: "whiteboard",
      id: "shared-whiteboard",
      label: "✏️ Bảng trắng",
      distance: wbDist,
    });

    const vendingDist = Math.hypot(
      pos.x - (CLASSROOM_VENDING_POS.x - 1.3),
      pos.z - CLASSROOM_VENDING_POS.z
    );
    consider({
      kind: "vending",
      id: "classroom-vending",
      label: "🧃 Mua nước",
      distance: vendingDist,
    });

    const shelfDist = Math.hypot(
      pos.x - (CLASSROOM_BOOKSHELF_POS.x - 1.3),
      pos.z - CLASSROOM_BOOKSHELF_POS.z
    );
    consider({
      kind: "bookshelf",
      id: "classroom-bookshelf",
      label: "🏆 Kệ sách",
      distance: shelfDist,
    });

    const jukeboxDist = Math.hypot(
      pos.x - (CLASSROOM_JUKEBOX_POS.x + 1.2),
      pos.z - CLASSROOM_JUKEBOX_POS.z
    );
    consider({
      kind: "jukebox",
      id: "classroom-jukebox",
      label: "🎹 Nhạc Lo-Fi",
      distance: jukeboxDist,
    });
  }

  if (layout.zone === "arcade") {
    const hallDist = Math.hypot(
      pos.x - ARCADE_HALL_POS.x,
      pos.z - (ARCADE_HALL_POS.z + 2.0)
    );
    consider({
      kind: "arcade_hall",
      id: "arcade-hall-of-fame",
      label: "🏆 Kho 24 Game",
      distance: hallDist,
    });
  }

  if (layout.zone === "walking_park") {
    const fountainDist = Math.hypot(
      pos.x - PARK_FOUNTAIN_POS.x,
      pos.z - (PARK_FOUNTAIN_POS.z + 2.8)
    );
    consider({
      kind: "park_fountain",
      id: "park-fountain",
      label: "⛲ Ước nguyện",
      distance: fountainDist,
    });

    const iceDist = Math.hypot(
      pos.x - PARK_ICECREAM_POS.x,
      pos.z - (PARK_ICECREAM_POS.z + 1.6)
    );
    consider({
      kind: "park_icecream",
      id: "park-icecream",
      label: "🍦 Lấy Kem",
      distance: iceDist,
    });
  }

  if (layout.zone === "swimming_pool") {
    const barDist = Math.hypot(
      pos.x - POOL_BAR_POS.x,
      pos.z - (POOL_BAR_POS.z + 1.9)
    );
    consider({
      kind: "pool_bar",
      id: "pool-tiki-bar",
      label: "🥥 Lấy Dừa tươi",
      distance: barDist,
    });
  }

  if (layout.zone === "soccer_field") {
    const boardDist = Math.hypot(
      pos.x - SOCCER_BOARD_POS.x,
      pos.z - (SOCCER_BOARD_POS.z + 1.7)
    );
    consider({
      kind: "soccer_board",
      id: "soccer-tactics-board",
      label: "⚽ Sân Bóng Đá",
      distance: boardDist,
    });
  }

  if (layout.zone === "library") {
    const kioskDist = Math.hypot(
      pos.x - LIBRARY_KIOSK_POS.x,
      pos.z - (LIBRARY_KIOSK_POS.z + 1.65)
    );
    consider({
      kind: "library_kiosk",
      id: "library-kiosk",
      label: "📚 Đố vui Code",
      distance: kioskDist,
    });
  }

  if (layout.zone === "ai_lab") {
    const coreDist = Math.hypot(
      pos.x - AI_LAB_CORE_POS.x,
      pos.z - (AI_LAB_CORE_POS.z + 2.0)
    );
    consider({
      kind: "ai_core",
      id: "ai-lab-core",
      label: "🤖 Ý tưởng AI",
      distance: coreDist,
    });
  }

  if (layout.zone === "cafe") {
    const barDist = Math.hypot(
      pos.x - CAFE_BAR_POS.x,
      pos.z - (CAFE_BAR_POS.z + 1.7)
    );
    consider({
      kind: "coffee_bar",
      id: "cafe-bar",
      label: "☕ Quầy Cafe",
      distance: barDist,
    });
  }

  if (layout.zone === "theater") {
    const popDist = Math.hypot(
      pos.x - (THEATER_POPCORN_POS.x + 1.5),
      pos.z - THEATER_POPCORN_POS.z
    );
    consider({
      kind: "popcorn_stand",
      id: "theater-popcorn",
      label: "🍿 Lấy Bắp rang",
      distance: popDist,
    });
  }

  if (layout.zone === "rooftop") {
    const koiDist = Math.hypot(
      pos.x - ROOFTOP_KOI_POS.x,
      pos.z - (ROOFTOP_KOI_POS.z + 2.4)
    );
    consider({
      kind: "koi_pond",
      id: "rooftop-koi",
      label: "🐟 Cho cá ăn",
      distance: koiDist,
    });
  }

  if (layout.zone === "playground") {
    const bobaDist = Math.hypot(pos.x - BOBA_COUNTER_POS.x, pos.z - (BOBA_COUNTER_POS.z + 1.8));
    consider({
      kind: "boba",
      id: "boba-counter",
      label: "🧋 Lấy Trà sữa",
      distance: bobaDist,
    });

    const photoDist = Math.hypot(pos.x - PHOTO_BOOTH_CENTER.x, pos.z - PHOTO_BOOTH_CENTER.z);
    consider({
      kind: "photo_booth",
      id: "photo-booth",
      label: "📸 Chụp ảnh",
      distance: photoDist,
    });
  }

  return best;
}

export function assignFocusSeatForUser(
  userId: string,
  role: "teacher" | "student",
  orderedUserIds: string[],
  seats: SeatSlot[]
): SeatSlot | null {
  if (role === "teacher") {
    return seats.find((s) => s.kind === "podium") ?? null;
  }
  const deskSeats = seats.filter(
    (s) => s.kind === "desk" && s.id.startsWith("seat-desk-")
  );
  if (deskSeats.length === 0) return null;
  const idx = orderedUserIds.indexOf(userId);
  const safeIdx = idx >= 0 ? idx : Math.abs(userId.charCodeAt(0));
  return deskSeats[safeIdx % deskSeats.length];
}

export function computeGatherPositionForUser(
  userId: string,
  role: "teacher" | "student",
  orderedStudentIds: string[],
  zone: RoomZone = "classroom"
): { x: number; z: number; yaw: number } {
  const cx = zone === "city" ? CITY_LANDMARKS.podium.x : 0;
  const podiumZ = zone === "city" ? CITY_LANDMARKS.podium.z : -7.1;
  if (role === "teacher") {
    return { x: cx, z: podiumZ, yaw: 0 };
  }
  const idx = Math.max(0, orderedStudentIds.indexOf(userId));
  const total = Math.max(1, orderedStudentIds.length);
  if (zone === "city") {
    // Xếp đội hình ngay trên thảm trung tâm rộng 6.8m bên trong Tòa Học Viện (x ∈ [-26.1..-21.9], z ∈ [-29.4..-18.0]),
    // đối diện trực tiếp Bục Giảng Thầy Giáo (-24.0, -32.6), 100% không vướng bàn máy tính hay tường kính!
    const perRow = Math.min(4, total);
    const row = Math.floor(idx / perRow);
    const col = idx % perRow;
    const rowCount = Math.min(perRow, total - row * perRow);
    const x = cx + (col - (rowCount - 1) / 2) * 1.32;
    const z = -29.4 + row * 1.45;
    return { x, z, yaw: Math.PI };
  }
  const perRow = Math.min(6, total);
  const row = Math.floor(idx / perRow);
  const col = idx % perRow;
  const rowCount = Math.min(perRow, total - row * perRow);
  const x = cx + (col - (rowCount - 1) / 2) * 1.45;
  const z = -4.6 + row * 1.35;
  return { x, z, yaw: Math.PI };
}

export function computePhotoFormationForUser(
  userId: string,
  role: "teacher" | "student",
  orderedUserIds: string[],
  zone: RoomZone = "playground"
): { x: number; z: number; yaw: number } {
  const center =
    zone === "city" ? CITY_LANDMARKS.photoBooth : PHOTO_BOOTH_CENTER;
  if (role === "teacher") {
    return { x: center.x, z: center.z - 0.6, yaw: 0 };
  }
  const idx = Math.max(0, orderedUserIds.indexOf(userId));
  const row = Math.floor(idx / 5);
  const col = idx % 5;
  const x = center.x + (col - 2) * 1.25;
  const z = center.z + 0.5 + row * 1.1;
  return { x, z, yaw: 0 };
}

export function sortRosterIds(players: Pick<PlayerState, "userId" | "role">[]): string[] {
  return [...players]
    .filter((p) => p.role === "student")
    .map((p) => p.userId)
    .sort();
}
