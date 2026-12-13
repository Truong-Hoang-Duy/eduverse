import { defaultAvatarForUser } from "./avatar";
import type { AABB, AvatarConfig } from "./types";

// ===================== 1. HỆ THỐNG CỬA BẢN LỀ & CỬA TRƯỢT 3D THỰC TẾ =====================

export type CityDoorId =
  | "door-academy"
  | "door-lab"
  | "door-arcade"
  | "door-expo"
  | "door-stadium"
  | "door-pool";

export type CityDoorStyle =
  | "double_glass"
  | "sliding_cyber"
  | "stadium_gate"
  | "resort_wood";

export interface CityDoorDef {
  id: CityDoorId;
  label: string;
  x: number;
  z: number;
  /** "x" = cửa nằm ngang dọc trục Đông-Tây; "z" = cửa nằm dọc trục Bắc-Nam */
  axis: "x" | "z";
  width: number;
  height: number;
  style: CityDoorStyle;
  accentHex: string;
}

export const CITY_DOORS: CityDoorDef[] = [
  {
    id: "door-academy",
    label: "Cửa Kính Tòa Học Viện",
    x: -24.0,
    z: -8.8,
    axis: "x",
    width: 3.4,
    height: 3.0,
    style: "double_glass",
    accentHex: "#2B8A9C",
  },
  {
    id: "door-lab",
    label: "Cửa Trượt Thư Viện & Lab AI",
    x: -37.8,
    z: -20.5,
    axis: "z",
    width: 3.2,
    height: 2.9,
    style: "sliding_cyber",
    accentHex: "#38BDF8",
  },
  {
    id: "door-arcade",
    label: "Cửa Tự Động Cyber Arcade",
    x: 21.0,
    z: -16.2,
    axis: "x",
    width: 3.4,
    height: 3.1,
    style: "sliding_cyber",
    accentHex: "#EC4899",
  },
  {
    id: "door-expo",
    label: "Cổng Kính Sảnh Triển Lãm",
    x: 43.5,
    z: -8.8,
    axis: "x",
    width: 3.4,
    height: 3.0,
    style: "double_glass",
    accentHex: "#F59E0B",
  },
  {
    id: "door-stadium",
    label: "Cổng Sân Bóng Đá",
    x: -3.4,
    z: 16.4,
    axis: "x",
    width: 3.2,
    height: 2.4,
    style: "stadium_gate",
    accentHex: "#22C55E",
  },
  {
    id: "door-pool",
    label: "Cổng Gỗ Hồ Bơi Bờ Biển",
    x: 26.0,
    z: 9.8,
    axis: "x",
    width: 3.2,
    height: 2.6,
    style: "resort_wood",
    accentHex: "#06B6D4",
  },
];

export const CITY_DOOR_BY_ID: Record<CityDoorId, CityDoorDef> = Object.fromEntries(
  CITY_DOORS.map((d) => [d.id, d])
) as Record<CityDoorId, CityDoorDef>;

/** Sinh hộp va chạm AABB khi cánh cửa đang ĐÓNG; khi MỞ thì hộp va chạm này biến mất để đi qua! */
export function getDoorClosedCollider(door: CityDoorDef): AABB {
  if (door.axis === "x") {
    return {
      id: `collider-${door.id}`,
      minX: door.x - door.width / 2,
      maxX: door.x + door.width / 2,
      minZ: door.z - 0.32,
      maxZ: door.z + 0.32,
    };
  }
  return {
    id: `collider-${door.id}`,
    minX: door.x - 0.32,
    maxX: door.x + 0.32,
    minZ: door.z - door.width / 2,
    maxZ: door.z + door.width / 2,
  };
}

/** Tường mặt tiền & tường bao kiến trúc của các tòa nhà chừa đúng ô cửa `CITY_DOORS` để mở cửa bước vào thực tế (0 đi xuyên tường!). */
export const CITY_ARCHITECTURAL_WALL_COLLIDERS: AABB[] = [
  // 1) Mặt tiền Nam & Tường Đông/Tây của Tòa Học viện + Thư viện/Lab AI (`door-academy` tại x=-24, z=-8.8, rộng 3.4m)
  { id: "wall-acad-front-left", minX: -51.8, maxX: -25.7, minZ: -9.18, maxZ: -8.42 },
  { id: "wall-acad-front-right", minX: -22.3, maxX: -10.7, minZ: -9.18, maxZ: -8.42 },
  { id: "wall-acad-west", minX: -51.9, maxX: -51.1, minZ: -36.6, maxZ: -8.5 },
  { id: "wall-acad-east", minX: -11.4, maxX: -10.6, minZ: -36.6, maxZ: -8.5 },
  // Vách kính ngăn Phòng Máy Tính và Thư viện/Lab AI (`door-lab` tại x=-37.8, z=-20.5, rộng 3.2m)
  { id: "wall-lab-div-north", minX: -38.18, maxX: -37.42, minZ: -36.2, maxZ: -22.1 },
  { id: "wall-lab-div-south", minX: -38.18, maxX: -37.42, minZ: -18.9, maxZ: -8.8 },

  // 2) Mặt tiền Nam & Tường Đông/Tây của Tòa Cyber Arcade (`door-arcade` tại x=21.0, z=-16.2, rộng 3.4m)
  { id: "wall-arc-front-left", minX: 8.7, maxX: 19.3, minZ: -16.58, maxZ: -15.82 },
  { id: "wall-arc-front-right", minX: 22.7, maxX: 33.3, minZ: -16.58, maxZ: -15.82 },
  { id: "wall-arc-west", minX: 8.6, maxX: 9.4, minZ: -36.7, maxZ: -15.9 },
  { id: "wall-arc-east", minX: 32.6, maxX: 33.4, minZ: -36.7, maxZ: -15.9 },

  // 3) Tường bao 4 phía Sảnh Triển Lãm (`door-expo` tại x=43.5, z=-8.8, rộng 3.4m)
  { id: "wall-expo-front-left", minX: 35.1, maxX: 41.8, minZ: -9.18, maxZ: -8.42 },
  { id: "wall-expo-front-right", minX: 45.2, maxX: 51.9, minZ: -9.18, maxZ: -8.42 },
  { id: "wall-expo-back", minX: 35.1, maxX: 51.9, minZ: -36.85, maxZ: -36.0 },
  { id: "wall-expo-west", minX: 35.0, maxX: 35.8, minZ: -36.7, maxZ: -8.5 },
  { id: "wall-expo-east", minX: 51.2, maxX: 52.0, minZ: -36.7, maxZ: -8.5 },

  // 4) Hàng rào bao quanh 4 phía Sân Vận Động Bóng Đá (`door-stadium` Bắc tại x=-3.4, z=16.4 & lối ra Nam rộng 4.4m tại x ∈ [-2.2..2.2])
  { id: "fence-stad-north-left", minX: -15.0, maxX: -5.0, minZ: 16.05, maxZ: 16.75 },
  { id: "fence-stad-north-right", minX: -1.8, maxX: 15.0, minZ: 16.05, maxZ: 16.75 },
  { id: "fence-stad-west", minX: -15.15, maxX: -14.45, minZ: 16.2, maxZ: 35.8 },
  { id: "fence-stad-east", minX: 14.45, maxX: 15.15, minZ: 16.2, maxZ: 35.8 },
  { id: "fence-stad-south-left", minX: -15.0, maxX: -2.2, minZ: 35.25, maxZ: 35.95 },
  { id: "fence-stad-south-right", minX: 2.2, maxX: 15.0, minZ: 35.25, maxZ: 35.95 },

  // 5) Hàng rào gỗ Khu Hồ Bơi Bờ Biển (`door-pool` tại x=26.0, z=9.8, rộng 3.2m)
  { id: "fence-pool-north-left", minX: 19.8, maxX: 24.4, minZ: 9.45, maxZ: 10.15 },
  { id: "fence-pool-north-right", minX: 27.6, maxX: 48.8, minZ: 9.45, maxZ: 10.15 },
  { id: "fence-pool-west", minX: 19.65, maxX: 20.35, minZ: 9.6, maxZ: 37.6 },
];

export function getActiveDoorColliders(
  openDoors: Partial<Record<CityDoorId, boolean>>
): AABB[] {
  return CITY_DOORS.filter((d) => !openDoors[d.id]).map((d) =>
    getDoorClosedCollider(d)
  );
}

// ===================== 2. ĐÈN GIAO THÔNG THẬT & XE ĐIỆN TỰ HÀNH =====================

export type TrafficSignalColor = "green" | "yellow" | "red";

export interface IntersectionTrafficState {
  eastWest: TrafficSignalColor;
  northSouth: TrafficSignalColor;
}

/** Chu kỳ đèn giao thông 16 giây tại Ngã Tư Trung Tâm để điều tiết xe buýt tự hành & người đi bộ! */
export function getIntersectionTrafficState(
  elapsedSec: number
): IntersectionTrafficState {
  const phase = ((elapsedSec % 16) + 16) % 16;
  if (phase < 6) {
    return { eastWest: "green", northSouth: "red" };
  }
  if (phase < 8) {
    return { eastWest: "yellow", northSouth: "red" };
  }
  if (phase < 14) {
    return { eastWest: "red", northSouth: "green" };
  }
  return { eastWest: "red", northSouth: "yellow" };
}

export interface CityShuttleState {
  id: "shuttle-beach" | "shuttle-academy";
  name: string;
  accentHex: string;
  x: number;
  z: number;
  /** +1 = chạy Tây -> Đông (làn z = +2.15), -1 = chạy Đông -> Tây (làn z = -2.15) */
  dirX: 1 | -1;
  speed: number;
  maxSpeed: number;
  isBraking: boolean;
  stoppedForPedestrian: boolean;
  nextStopId: string;
}

export const SHUTTLE_HALF_LENGTH = 1.82;
export const SHUTTLE_HALF_WIDTH = 0.86;

export function createInitialCityShuttles(): CityShuttleState[] {
  return [
    {
      id: "shuttle-beach",
      name: "🚌 Xe Điện Tuyến Biển",
      accentHex: "#10B981",
      x: -36.0,
      z: 2.15,
      dirX: 1,
      speed: 6.4,
      maxSpeed: 6.4,
      isBraking: false,
      stoppedForPedestrian: false,
      nextStopId: "bus-beach",
    },
    {
      id: "shuttle-academy",
      name: "🚌 Xe Điện Tuyến Học Viện",
      accentHex: "#0EA5E9",
      x: 36.0,
      z: -2.15,
      dirX: -1,
      speed: 6.1,
      maxSpeed: 6.1,
      isBraking: false,
      stoppedForPedestrian: false,
      nextStopId: "bus-academy",
    },
  ];
}

/** Sinh hộp va chạm AABB rắn cho 2 Xe Điện Tự Hành để người chơi KHÔNG bao giờ đi xuyên qua thân xe! */
export function getShuttleColliders(shuttles: CityShuttleState[]): AABB[] {
  return shuttles.map((s) => ({
    id: `collider-${s.id}`,
    minX: s.x - SHUTTLE_HALF_LENGTH,
    maxX: s.x + SHUTTLE_HALF_LENGTH,
    minZ: s.z - SHUTTLE_HALF_WIDTH,
    maxZ: s.z + SHUTTLE_HALF_WIDTH,
  }));
}

/**
 * Mô phỏng 60 FPS Xe Điện Tự Hành thông minh:
 * - Tự phanh dừng trước vạch Zebra khi Đèn Đỏ / Đèn Vàng.
 * - Phát hiện người chơi / NPC đang đứng chắn phía trước đầu xe (trong khoảng 5.2m) để PHANH MƯỢT & bật đèn phanh đỏ,
 *   tuyệt đối không cán xuyên qua người!
 */
export function stepCityShuttles(
  shuttles: CityShuttleState[],
  dt: number,
  elapsedSec: number,
  obstacles: { x: number; z: number; y?: number }[]
): { shuttles: CityShuttleState[]; anyNewlyHonked: boolean } {
  const signal = getIntersectionTrafficState(elapsedSec);
  let anyNewlyHonked = false;

  const next = shuttles.map((s) => {
    const mustStopLight =
      signal.eastWest !== "green" &&
      (s.dirX === 1
        ? s.x >= -14.0 && s.x <= -9.4
        : s.x <= 14.0 && s.x >= 9.4);

    let personAhead = false;
    for (const obs of obstacles) {
      if ((obs.y ?? 0) >= 1.25) continue;
      const ahead = (obs.x - s.x) * s.dirX;
      const lateral = Math.abs(obs.z - s.z);
      if (
        ahead > -SHUTTLE_HALF_LENGTH * 0.4 &&
        ahead < SHUTTLE_HALF_LENGTH + 3.6 &&
        lateral < SHUTTLE_HALF_WIDTH + 0.68
      ) {
        personAhead = true;
        break;
      }
    }

    if (personAhead && !s.stoppedForPedestrian && s.speed > 1.8) {
      anyNewlyHonked = true;
    }

    const shouldBrake = mustStopLight || personAhead;
    const nextSpeed = shouldBrake
      ? Math.max(0, s.speed - 20.0 * dt)
      : Math.min(s.maxSpeed, s.speed + 7.5 * dt);

    let nextX = s.x + s.dirX * nextSpeed * dt;
    if (s.dirX === 1 && nextX > 51.5) nextX = -51.5;
    if (s.dirX === -1 && nextX < -51.5) nextX = 51.5;

    return {
      ...s,
      x: nextX,
      speed: nextSpeed,
      isBraking: shouldBrake || nextSpeed < s.maxSpeed * 0.85,
      stoppedForPedestrian: personAhead,
    };
  });

  return { shuttles: next, anyNewlyHonked };
}

/**
 * Xử lý va chạm thân-với-thân chống xuyên thấu 100% giữa Người chơi với Xe Điện Tự Hành & Người đi bộ NPC:
 * - Nếu người chơi lỡ nằm trong vùng thân Xe Điện (khi y < 1.24), đẩy mượt người chơi ra mép làn đường/vỉa hè gần nhất.
 * - Nếu người chơi chạm sát Người đi bộ NPC, tách mềm 2 bên theo bán kính cơ thể thực (0.42m + 0.38m).
 */
export function resolveShuttleAndNpcBodyPush(
  px: number,
  pz: number,
  py: number,
  shuttles: CityShuttleState[],
  npcs: { x: number; z: number }[],
  playerRadius: number = 0.44,
  roamingVendors: { x: number; z: number }[] = []
): { x: number; z: number; pushedByShuttle: boolean } {
  let x = px;
  let z = pz;
  let pushedByShuttle = false;

  if (py < 1.24) {
    for (const s of shuttles) {
      const minX = s.x - SHUTTLE_HALF_LENGTH - playerRadius;
      const maxX = s.x + SHUTTLE_HALF_LENGTH + playerRadius;
      const minZ = s.z - SHUTTLE_HALF_WIDTH - playerRadius;
      const maxZ = s.z + SHUTTLE_HALF_WIDTH + playerRadius;

      if (x > minX && x < maxX && z > minZ && z < maxZ) {
        pushedByShuttle = true;
        const penLeft = x - minX;
        const penRight = maxX - x;
        const penTop = z - minZ;
        const penBottom = maxZ - z;
        // Ưu tiên đẩy sang 2 bên hông xe (về phía vỉa hè) để an toàn và tự nhiên nhất!
        const minPenZ = Math.min(penTop, penBottom);
        const minPenX = Math.min(penLeft, penRight);
        if (minPenZ <= minPenX * 1.35) {
          z = penTop < penBottom ? minZ - 0.02 : maxZ + 0.02;
        } else {
          x = penLeft < penRight ? minX - 0.02 : maxX + 0.02;
        }
      }
    }
  }

  if (py < 1.3) {
    const vendorMinDist = playerRadius + 0.76;
    for (const v of roamingVendors) {
      const dx = x - v.x;
      const dz = z - v.z;
      const dist = Math.hypot(dx, dz);
      if (dist < vendorMinDist) {
        if (dist < 0.001) {
          z += vendorMinDist;
        } else {
          const push = vendorMinDist - dist;
          x += (dx / dist) * push;
          z += (dz / dist) * push;
        }
      }
    }
  }

  if (py < 1.15) {
    const minDist = playerRadius + 0.36;
    for (const npc of npcs) {
      const dx = x - npc.x;
      const dz = z - npc.z;
      const dist = Math.hypot(dx, dz);
      if (dist < minDist) {
        if (dist < 0.001) {
          z += minDist;
        } else {
          const push = minDist - dist;
          x += (dx / dist) * push;
          z += (dz / dist) * push;
        }
      }
    }
  }

  return { x, z, pushedByShuttle };
}

// ===================== 3. TRẠM XE BUÝT ĐÔ THỊ THÔNG MINH =====================

export interface CityBusStopDef {
  id: string;
  name: string;
  x: number;
  z: number;
  nextStopId: string;
  dropX: number;
  dropZ: number;
}

export const CITY_BUS_STOPS: CityBusStopDef[] = [
  {
    id: "bus-academy",
    name: "Trạm Học Viện & Công Viên",
    x: -17.5,
    z: -5.6,
    nextStopId: "bus-downtown",
    dropX: -17.5,
    dropZ: -3.6,
  },
  {
    id: "bus-downtown",
    name: "Trạm Phố Game & Triển Lãm",
    x: 34.5,
    z: -5.6,
    nextStopId: "bus-beach",
    dropX: 34.5,
    dropZ: -3.6,
  },
  {
    id: "bus-beach",
    name: "Trạm Sân Bóng & Hồ Bơi Biển",
    x: 18.0,
    z: 5.6,
    nextStopId: "bus-academy",
    dropX: 18.0,
    dropZ: 3.6,
  },
];

// ===================== 4. HỆ THỐNG 10 NGƯỜI ĐI BỘ NPC & CÂU ĐỐ HỌC TẬP =====================

export interface NpcQuizQuestion {
  id: string;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  rewardXp: number;
  rewardCoins: number;
}

export interface CityNpcPedestrian {
  id: string;
  name: string;
  roleBadge: string;
  greeting: string;
  ambientQuotes: string[];
  speed: number;
  waypoints: { x: number; z: number }[];
  avatar: AvatarConfig;
  quizzes?: NpcQuizQuestion[];
}

export const CITY_NPC_PEDESTRIANS: CityNpcPedestrian[] = [
  {
    id: "npc-mentor-minh",
    name: "Thầy Minh AI",
    roleBadge: "🤖 Chuyên gia AI",
    greeting:
      "Chào em! Đi dạo Quảng trường Trung tâm mát chứ? Thử 1 câu đố AI để nhận Xu mở khóa Siêu xe nhé!",
    ambientQuotes: [
      "Prompt càng rõ ràng, AI hỗ trợ càng chuẩn! ✨",
      "Nhớ bấm phím E mở cửa bước vào Tòa Học viện nhé!",
    ],
    speed: 1.55,
    waypoints: [
      { x: -7.2, z: -6.2 },
      { x: 7.2, z: -6.2 },
      { x: 7.2, z: 6.2 },
      { x: -7.2, z: 6.2 },
    ],
    avatar: {
      ...defaultAvatarForUser("npc-minh", "teacher"),
      gender: "male",
      outfitStyle: "polo_uniform",
      shirtColor: "#0EA5E9",
      eyewear: "glasses",
    },
    quizzes: [
      {
        id: "q-ai-1",
        topic: "Trí tuệ Nhân tạo (AI)",
        question: "Khi viết Prompt nhờ AI giải thích code, cách nào hiệu quả nhất?",
        options: [
          "Chỉ gõ đúng 1 chữ 'sửa'",
          "Nêu rõ ngôn ngữ, đoạn code bị lỗi và thông báo lỗi",
          "Gõ toàn bộ bằng ký tự đặc biệt",
          "Không gửi đoạn code nào cả",
        ],
        correctIndex: 1,
        explanation:
          "Cung cấp đủ ngữ cảnh (ngôn ngữ + code + thông báo lỗi) giúp AI chỉ ra nguyên nhân chính xác ngay lập tức!",
        rewardXp: 30,
        rewardCoins: 20,
      },
      {
        id: "q-ai-2",
        topic: "Machine Learning",
        question: "Trong Học máy (Machine Learning), dữ liệu dùng để dạy mô hình gọi là gì?",
        options: [
          "Tập dữ liệu huấn luyện (Training Data)",
          "Tệp âm thanh MP3",
          "Bộ nhớ tạm Clipboard",
          "Biến toàn cục CSS",
        ],
        correctIndex: 0,
        explanation:
          "Mô hình Machine Learning học quy luật từ Training Data trước khi dự đoán trên dữ liệu mới!",
        rewardXp: 30,
        rewardCoins: 20,
      },
    ],
  },
  {
    id: "npc-dev-linh",
    name: "Chị Linh WebDev",
    roleBadge: "🌐 Kỹ sư Web",
    greeting:
      "Chị vừa từ Tòa Học viện ra! Đố em 1 câu HTML/CSS/JS siêu nhanh lấy thưởng nào!",
    ambientQuotes: [
      "Flexbox và Grid giúp dựng bố cục web cực gọn! 💻",
      "Trong Học viện có đủ 16 máy tính chạy được code thật đấy!",
    ],
    speed: 1.7,
    waypoints: [
      { x: -34.0, z: -6.0 },
      { x: -12.0, z: -6.0 },
      { x: -12.0, z: -7.4 },
      { x: -34.0, z: -7.4 },
    ],
    avatar: {
      ...defaultAvatarForUser("npc-linh", "student"),
      gender: "female",
      hairStyle: "long_straight",
      outfitStyle: "pleated_skirt",
      shirtColor: "#EC4899",
    },
    quizzes: [
      {
        id: "q-web-1",
        topic: "Lập trình Web",
        question: "Thẻ HTML nào dùng để tạo một nút bấm tương tác trên trang web?",
        options: ["<button>", "<image>", "<paragraph>", "<folder>"],
        correctIndex: 0,
        explanation: "Thẻ <button> tạo nút bấm chuẩn hỗ trợ cả chuột lẫn bàn phím!",
        rewardXp: 25,
        rewardCoins: 20,
      },
      {
        id: "q-web-2",
        topic: "JavaScript",
        question: "Trong JavaScript, từ khóa nào khai báo hằng số không gán lại giá trị?",
        options: ["var", "let", "const", "loop"],
        correctIndex: 2,
        explanation: "const dùng cho biến không gán lại tham chiếu, giúp code an toàn và dễ đọc!",
        rewardXp: 25,
        rewardCoins: 20,
      },
    ],
  },
  {
    id: "npc-python-khoa",
    name: "Anh Khoa Python",
    roleBadge: "🐍 Cao thủ Python",
    greeting:
      "Nghe tiếng đàn Guitar với cá Koi ở Công viên thư giãn ghê! Làm 1 câu Python nhận Xu nhé?",
    ambientQuotes: [
      "Python viết ngắn gọn mà xử lý dữ liệu siêu mạnh! 🐍",
      "Gần cầu gỗ Hồ cá Koi có Tinh thể Tri thức ẩn đấy!",
    ],
    speed: 1.45,
    waypoints: [
      { x: -38.0, z: 7.4 },
      { x: -20.0, z: 7.4 },
      { x: -20.0, z: 20.0 },
      { x: -38.0, z: 20.0 },
    ],
    avatar: {
      ...defaultAvatarForUser("npc-khoa", "student"),
      gender: "male",
      hairStyle: "spiky",
      outfitStyle: "hoodie",
      shirtColor: "#10B981",
    },
    quizzes: [
      {
        id: "q-py-1",
        topic: "Python Cơ bản",
        question: "Kết quả của biểu thức len(['Code', 'Luma', '3D']) trong Python là bao nhiêu?",
        options: ["2", "3", "10", "0"],
        correctIndex: 1,
        explanation: "Danh sách có 3 phần tử chuỗi nên hàm len() trả về 3!",
        rewardXp: 25,
        rewardCoins: 20,
      },
      {
        id: "q-py-2",
        topic: "Vòng lặp Python",
        question: "Vòng lặp `for i in range(4):` sẽ chạy với các giá trị i nào?",
        options: ["1, 2, 3, 4", "0, 1, 2, 3", "0, 1, 2, 3, 4", "4"],
        correctIndex: 1,
        explanation: "range(4) sinh dãy 4 số bắt đầu từ 0 đến 3: 0, 1, 2, 3!",
        rewardXp: 30,
        rewardCoins: 20,
      },
    ],
  },
  {
    id: "npc-gamer-vu",
    name: "Vũ GameDev",
    roleBadge: "🕹️ Thiết kế Game",
    greeting:
      "Mở cửa trượt vào Cyber Arcade chưa bạn ơi? Trả lời đúng câu đố GameDev này mình tặng Xu ngay!",
    ambientQuotes: [
      "Mỗi khung hình 60 FPS chỉ có ~16.6ms để tính toán thôi! ⚡",
      "Bấm phím V ngoài đường là gọi được xe lướt khắp phố!",
    ],
    speed: 1.65,
    waypoints: [
      { x: 10.5, z: -6.2 },
      { x: 32.5, z: -6.2 },
      { x: 32.5, z: -8.0 },
      { x: 10.5, z: -8.0 },
    ],
    avatar: {
      ...defaultAvatarForUser("npc-vu", "student"),
      gender: "male",
      hairStyle: "anime_tuft",
      outfitStyle: "hoodie",
      shirtColor: "#8B5CF6",
      headAccessory: "headphones",
    },
    quizzes: [
      {
        id: "q-game-1",
        topic: "Tư duy Làm Game",
        question:
          "Trong hệ trục tọa độ game, để nhân vật di chuyển sang phải màn hình ta thường thay đổi gì?",
        options: [
          "Tăng tọa độ X của nhân vật",
          "Xóa hình nền của game",
          "Đổi phông chữ tiêu đề",
          "Tắt âm thanh loa",
        ],
        correctIndex: 0,
        explanation: "Tăng giá trị trục hoành X giúp nhân vật tiến về phía bên phải!",
        rewardXp: 25,
        rewardCoins: 20,
      },
    ],
  },
  {
    id: "npc-striker-nam",
    name: "Đội trưởng Nam",
    roleBadge: "⚽ Tiền đạo Sân Bóng",
    greeting:
      "Mở cổng Sân bóng đá vào làm vài cú sút xa [F] không? Khởi động trí não 1 câu nhé!",
    ambientQuotes: [
      "Đứng gần bóng bấm phím F là tung cú sút sấm sét! ⚽",
      "Nhắm sút góc chữ A trên Sân bóng đá là thủ môn khó cản phá nhất!",
    ],
    speed: 1.85,
    waypoints: [
      { x: -12.0, z: 10.8 },
      { x: 12.0, z: 10.8 },
      { x: 12.0, z: 12.4 },
      { x: -12.0, z: 12.4 },
    ],
    avatar: {
      ...defaultAvatarForUser("npc-nam", "student"),
      gender: "male",
      hairStyle: "buzz",
      outfitStyle: "sport_jersey",
      shirtColor: "#EF4444",
    },
    quizzes: [
      {
        id: "q-logic-1",
        topic: "Thuật toán & Logic",
        question:
          "Đội Xanh ghi 2 quả vùng 7 điểm và 1 quả vùng 5 điểm. Tổng điểm biểu thức `2 * 7 + 5` là?",
        options: ["14", "19", "24", "17"],
        correctIndex: 1,
        explanation: "Phép nhân thực hiện trước: 2 * 7 = 14, cộng 5 bằng 19 điểm!",
        rewardXp: 25,
        rewardCoins: 20,
      },
    ],
  },
  {
    id: "npc-designer-mai",
    name: "Bạn Mai UI/UX",
    roleBadge: "🎨 Thiết kế Sản phẩm",
    greeting:
      "Sảnh Triển lãm với Hồ bơi Bờ biển lên hình đẹp mê luôn! Đố bạn 1 bí quyết trình bày sản phẩm nhé!",
    ambientQuotes: [
      "Sản phẩm cuối khóa có ảnh bìa rõ nét sẽ thu hút cả lớp! 🚀",
      "Ra cầu cảng gỗ phía Đông Nam ngắm thuyền buồm thích lắm!",
    ],
    speed: 1.5,
    waypoints: [
      { x: 20.0, z: 6.4 },
      { x: 45.0, z: 6.4 },
      { x: 45.0, z: 8.2 },
      { x: 20.0, z: 8.2 },
    ],
    avatar: {
      ...defaultAvatarForUser("npc-mai", "student"),
      gender: "female",
      hairStyle: "twin_tails",
      outfitStyle: "pleated_skirt",
      shirtColor: "#F59E0B",
    },
    quizzes: [
      {
        id: "q-ux-1",
        topic: "Thuyết trình Sản phẩm (Demo Day)",
        question: "Khi thuyết trình sản phẩm cuối khóa trong 3 phút, phần nào nên mở đầu?",
        options: [
          "Đọc từng dòng mã CSS từ dòng 1 đến dòng 500",
          "Giới thiệu bài toán thực tế & demo trực tiếp tính năng chính",
          "Tắt màn hình không chiếu sản phẩm",
          "Chỉ nói về cấu hình máy tính",
        ],
        correctIndex: 1,
        explanation:
          "Nêu vấn đề thực tế và demo ngay tính năng cốt lõi giúp khán giả hiểu giá trị sản phẩm trong 30 giây đầu!",
        rewardXp: 25,
        rewardCoins: 20,
      },
    ],
  },
  // 4 Công dân / Học viên đi bộ dạo phố tạo sinh khí nhộn nhịp trên các vỉa hè
  {
    id: "npc-citizen-1",
    name: "Bạn An K12",
    roleBadge: "🎒 Học viên",
    greeting: "Chào bạn! Mình đang đi bộ qua Thư viện đọc sách Python đây!",
    ambientQuotes: ["Đi bộ trên vỉa hè ngắm phố xá vui ghê!", "Chúc bạn học tốt nhé! 👋"],
    speed: 1.4,
    waypoints: [
      { x: -46.0, z: -5.2 },
      { x: -8.0, z: -5.2 },
      { x: -8.0, z: 5.2 },
      { x: -46.0, z: 5.2 },
    ],
    avatar: {
      ...defaultAvatarForUser("npc-c1", "student"),
      gender: "female",
      hairStyle: "ponytail",
      outfitStyle: "polo_uniform",
      shirtColor: "#14B8A6",
    },
  },
  {
    id: "npc-citizen-2",
    name: "Bạn Bảo Coder",
    roleBadge: "🎒 Học viên",
    greeting: "Mình vừa uống Matcha ở Cafe Góc Phố xong, tỉnh táo hẳn!",
    ambientQuotes: ["Quán Cafe Góc Phố có bàn thảo luận nhóm tiện thật! ☕"],
    speed: 1.5,
    waypoints: [
      { x: 8.5, z: -5.2 },
      { x: 48.0, z: -5.2 },
      { x: 48.0, z: 5.2 },
      { x: 8.5, z: 5.2 },
    ],
    avatar: {
      ...defaultAvatarForUser("npc-c2", "student"),
      gender: "male",
      hairStyle: "side_part",
      outfitStyle: "hoodie",
      shirtColor: "#3B82F6",
    },
  },
  {
    id: "npc-citizen-3",
    name: "Bạn Thảo Resort",
    roleBadge: "🏖️ Du khách",
    greeting: "Nước Hồ bơi Bờ biển mát lắm, thử nhảy cầu lò xo xem!",
    ambientQuotes: ["Gió biển thổi mát rượi luôn! 🌴"],
    speed: 1.3,
    waypoints: [
      { x: 20.0, z: 36.5 },
      { x: 46.0, z: 36.5 },
      { x: 46.0, z: 38.8 },
      { x: 20.0, z: 38.8 },
    ],
    avatar: {
      ...defaultAvatarForUser("npc-c3", "student"),
      gender: "female",
      hairStyle: "bob",
      outfitStyle: "summer_swim",
      shirtColor: "#FB7185",
    },
  },
  {
    id: "npc-citizen-4",
    name: "Bạn Huy Robotics",
    roleBadge: "🤖 CLB Robot",
    greeting: "Phòng Lab AI phía Tây Học viện có bài lập trình Robot vượt mê cung hay lắm!",
    ambientQuotes: ["Đèn xanh rồi, qua đường thôi! 🚦"],
    speed: 1.55,
    waypoints: [
      { x: -5.5, z: -34.0 },
      { x: -5.5, z: -8.0 },
      { x: 5.5, z: -8.0 },
      { x: 5.5, z: -34.0 },
    ],
    avatar: {
      ...defaultAvatarForUser("npc-c4", "student"),
      gender: "male",
      hairStyle: "neat",
      outfitStyle: "polo_uniform",
      shirtColor: "#6366F1",
    },
  },
];

/** Tính vị trí & góc quay mượt theo thời gian của từng Người đi bộ NPC trên lộ trình khép kín. */
export function computeNpcTransformAtTime(
  npc: CityNpcPedestrian,
  elapsedSec: number
): { x: number; z: number; yaw: number; quote: string | null } {
  const pts = npc.waypoints;
  if (pts.length === 0) return { x: 0, z: 0, yaw: 0, quote: null };
  if (pts.length === 1) return { x: pts[0].x, z: pts[0].z, yaw: 0, quote: null };

  const segLengths: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    segLengths.push(d);
    totalLen += d;
  }
  if (totalLen <= 0.01) return { x: pts[0].x, z: pts[0].z, yaw: 0, quote: null };

  let dist = ((elapsedSec * npc.speed) % totalLen + totalLen) % totalLen;
  let segIdx = 0;
  while (segIdx < segLengths.length - 1 && dist > segLengths[segIdx]) {
    dist -= segLengths[segIdx];
    segIdx++;
  }

  const a = pts[segIdx];
  const b = pts[(segIdx + 1) % pts.length];
  const segLen = Math.max(0.001, segLengths[segIdx]);
  const t = dist / segLen;
  const x = a.x + (b.x - a.x) * t;
  const z = a.z + (b.z - a.z) * t;
  const yaw = Math.atan2(b.x - a.x, b.z - a.z);

  // Cứ mỗi 14 giây hiển thị bóng thoại thân thiện trong 5 giây
  const cycle = (elapsedSec + npc.id.charCodeAt(4) * 1.7) % 14;
  const quoteIdx =
    Math.floor((elapsedSec + npc.id.charCodeAt(4)) / 14) %
    Math.max(1, npc.ambientQuotes.length);
  const quote =
    cycle < 4.8 && npc.ambientQuotes.length > 0
      ? npc.ambientQuotes[quoteIdx]
      : null;

  return { x, z, yaw, quote };
}

// ===================== 5. TINH THỂ TRI THỨC 3D SƯU TẦM KHẮP THÀNH PHỐ =====================

export interface KnowledgeCrystalDef {
  id: string;
  title: string;
  fact: string;
  x: number;
  z: number;
  colorHex: string;
  rewardXp: number;
  rewardCoins: number;
}

export const CITY_KNOWLEDGE_CRYSTALS: KnowledgeCrystalDef[] = [
  {
    id: "crystal-library",
    title: "Tinh Thể Thuật Toán",
    fact: "💡 Mẹo Code: Tìm kiếm nhị phân (Binary Search) đoán số trong 1.000.000 phần tử chỉ mất tối đa 20 bước!",
    x: -45.0,
    z: -33.2,
    colorHex: "#38BDF8",
    rewardXp: 25,
    rewardCoins: 15,
  },
  {
    id: "crystal-koi",
    title: "Tinh Thể Sáng Tạo",
    fact: "💡 Mẹo Debug: Giải thích từng dòng code cho một chú vịt cao su (Rubber Duck Debugging) giúp tự tìm ra 70% bug!",
    x: -31.5,
    z: 24.5,
    colorHex: "#34D399",
    rewardXp: 25,
    rewardCoins: 15,
  },
  {
    id: "crystal-pier",
    title: "Tinh Thể Đại Dương",
    fact: "💡 Kiến thức Web: Hơn 98% website toàn cầu sử dụng JavaScript hoặc TypeScript ở phía trình duyệt!",
    x: 35.0,
    z: 42.2,
    colorHex: "#22D3EE",
    rewardXp: 25,
    rewardCoins: 15,
  },
  {
    id: "crystal-expo",
    title: "Tinh Thể Khởi Nghiệp",
    fact: "💡 Bí quyết Demo Day: Luôn chuẩn bị sẵn dữ liệu mẫu đẹp để phần trình diễn sản phẩm mượt mà ấn tượng nhất!",
    x: 43.5,
    z: -12.5,
    colorHex: "#FBBF24",
    rewardXp: 25,
    rewardCoins: 15,
  },
  {
    id: "crystal-arcade",
    title: "Tinh Thể Game Engine",
    fact: "💡 Đồ họa 3D: Mọi vật thể 3D trong game đều được ghép từ hàng nghìn hình tam giác nhỏ xử lý song song trên GPU!",
    x: 11.2,
    z: -18.2,
    colorHex: "#F472B6",
    rewardXp: 25,
    rewardCoins: 15,
  },
];

// ===================== 6. PHƯƠNG TIỆN ĐÔ THỊ [V] & HỘ CHIẾU NHIỆM VỤ HỌC TẬP (0 DB) =====================

export type CityVehicleId =
  | "hoverboard"
  | "scooter"
  | "convertible"
  | "cyber_car";

export interface CityVehicleDef {
  id: CityVehicleId;
  emoji: string;
  name: string;
  speed: number;
  costCoins: number;
  accentHex: string;
  desc: string;
}

export const CITY_VEHICLES: CityVehicleDef[] = [
  {
    id: "hoverboard",
    emoji: "🛹",
    name: "Ván Trượt Hoverboard Neon",
    speed: 10.6,
    costCoins: 0,
    accentHex: "#22D3EE",
    desc: "Mở sẵn · Lướt êm trên vỉa hè & công viên",
  },
  {
    id: "scooter",
    emoji: "🛵",
    name: "Xe Scooter Điện Campus",
    speed: 11.5,
    costCoins: 0,
    accentHex: "#10B981",
    desc: "Mở sẵn · Nhỏ gọn dạo quanh 6 khu phố",
  },
  {
    id: "convertible",
    emoji: "🏎️",
    name: "Xe Thể Thao Mui Trần",
    speed: 12.6,
    costCoins: 0,
    accentHex: "#EF4444",
    desc: "Mở sẵn · Sơn theo màu áo nhân vật cực chất",
  },
  {
    id: "cyber_car",
    emoji: "🚓",
    name: "Siêu Xe Cyber Neon",
    speed: 14.2,
    costCoins: 50,
    accentHex: "#F59E0B",
    desc: "Đổi bằng 50 Xu học tập · Tốc độ tối đa & viền LED",
  },
];

export const CITY_VEHICLE_BY_ID: Record<CityVehicleId, CityVehicleDef> =
  Object.fromEntries(CITY_VEHICLES.map((v) => [v.id, v])) as Record<
    CityVehicleId,
    CityVehicleDef
  >;

export type CityQuestId =
  | "open_doors"
  | "npc_riddles"
  | "collect_crystals"
  | "practice_station"
  | "outdoor_sport"
  | "city_transit";

export interface CityQuestDef {
  id: CityQuestId;
  emoji: string;
  title: string;
  target: number;
  rewardXp: number;
  rewardCoins: number;
}

export const CITY_QUESTS: CityQuestDef[] = [
  {
    id: "open_doors",
    emoji: "🚪",
    title: "Mở 2 cánh cửa tòa nhà / sân vận động",
    target: 2,
    rewardXp: 20,
    rewardCoins: 15,
  },
  {
    id: "npc_riddles",
    emoji: "🧠",
    title: "Giải đúng 2 câu đố lập trình cùng Người đi bộ",
    target: 2,
    rewardXp: 40,
    rewardCoins: 30,
  },
  {
    id: "collect_crystals",
    emoji: "💎",
    title: "Thu thập 3 Tinh thể Tri thức quanh thành phố",
    target: 3,
    rewardXp: 45,
    rewardCoins: 30,
  },
  {
    id: "practice_station",
    emoji: "💻",
    title: "Trải nghiệm 1 máy tính Học viện hoặc máy Arcade",
    target: 1,
    rewardXp: 35,
    rewardCoins: 20,
  },
  {
    id: "outdoor_sport",
    emoji: "⚽",
    title: "Đá bóng trên Sân bóng đá hoặc xuống bơi Hồ bơi Biển",
    target: 1,
    rewardXp: 25,
    rewardCoins: 15,
  },
  {
    id: "city_transit",
    emoji: "🚏",
    title: "Đi Xe buýt nhanh hoặc tung xu Đài phun nước",
    target: 1,
    rewardXp: 20,
    rewardCoins: 15,
  },
];

export interface CityPassportState {
  xp: number;
  coins: number;
  selectedVehicle: CityVehicleId;
  unlockedVehicles: CityVehicleId[];
  collectedCrystals: string[];
  solvedQuizIds: string[];
  openedDoorIds: string[];
  questProgress: Record<CityQuestId, number>;
  completedQuests: CityQuestId[];
}

export function createInitialCityPassport(): CityPassportState {
  return {
    xp: 0,
    coins: 10,
    selectedVehicle: "convertible",
    unlockedVehicles: ["hoverboard", "scooter", "convertible"],
    collectedCrystals: [],
    solvedQuizIds: [],
    openedDoorIds: [],
    questProgress: {
      open_doors: 0,
      npc_riddles: 0,
      collect_crystals: 0,
      practice_station: 0,
      outdoor_sport: 0,
      city_transit: 0,
    },
    completedQuests: [],
  };
}

export function computePassportLevel(xp: number): {
  level: number;
  title: string;
  nextLevelXp: number;
} {
  if (xp >= 280) {
    return { level: 4, title: "👑 Huyền Thoại CodeLuma", nextLevelXp: 400 };
  }
  if (xp >= 160) {
    return { level: 3, title: "🌟 Kiến Trúc Sư Đô Thị Số", nextLevelXp: 280 };
  }
  if (xp >= 70) {
    return { level: 2, title: "⚡ Kỹ Sư Trẻ Năng Động", nextLevelXp: 160 };
  }
  return { level: 1, title: "🌱 Tân Binh Phố Code", nextLevelXp: 70 };
}

/** Cập nhật tiến độ nhiệm vụ Thành phố & tự cộng thưởng Xu + XP ngay khi cán mốc! */
export function recordCityQuestStep(
  state: CityPassportState,
  questId: CityQuestId,
  increment: number = 1
): { next: CityPassportState; justCompleted: CityQuestDef | null } {
  const def = CITY_QUESTS.find((q) => q.id === questId);
  if (!def) return { next: state, justCompleted: null };

  const prevVal = state.questProgress[questId] ?? 0;
  const nextVal = Math.min(def.target, prevVal + increment);
  const alreadyDone = state.completedQuests.includes(questId);
  const nowDone = !alreadyDone && nextVal >= def.target;

  const next: CityPassportState = {
    ...state,
    xp: state.xp + (nowDone ? def.rewardXp : 0),
    coins: state.coins + (nowDone ? def.rewardCoins : 0),
    questProgress: {
      ...state.questProgress,
      [questId]: nextVal,
    },
    completedQuests: nowDone
      ? [...state.completedQuests, questId]
      : state.completedQuests,
  };

  return { next, justCompleted: nowDone ? def : null };
}
