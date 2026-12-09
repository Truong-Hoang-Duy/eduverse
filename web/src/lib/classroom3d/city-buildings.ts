import type { GrabbablePropKind } from "./city-grabbables";
import type { CityDoorId } from "./city-life";
import type { AABB, SeatSlot } from "./types";

// ============================================================================
// 1. HỆ THỐNG BỜ RÀO TƯỜNG ĐÁ, SẮT MỸ THUẬT & HÀNG RÀO CÂY XANH KHUÔN VIÊN
// ============================================================================

export type FenceVisualStyle =
  | "academy_wrought_iron"
  | "garden_white_picket"
  | "urban_brick_hedge";

export interface CampusFenceSegmentDef {
  id: string;
  style: FenceVisualStyle;
  /** Tọa độ tâm đoạn rào */
  x: number;
  z: number;
  length: number;
  axis: "x" | "z";
  /** Có chậu đèn trụ đá hai đầu đoạn rào hay không */
  endPillars?: boolean;
}

/**
 * Hệ thống bờ rào tường gạch đá + song sắt mỹ thuật + hàng rào cây xanh cắt tỉa
 * bao quanh Tòa Học Viện và Công Viên Hồ Cá Koi (chừa rộng 8.4m cổng chính Học Viện & các lối đi!).
 */
export const CITY_PERIMETER_FENCE_SEGMENTS: CampusFenceSegmentDef[] = [
  // --- Khuôn viên Tòa Học Viện CodeLuma (Tây-Bắc) ---
  {
    id: "fence-acad-north",
    style: "academy_wrought_iron",
    x: -31.2,
    z: -38.2,
    length: 43.2,
    axis: "x",
    endPillars: true,
  },
  {
    id: "fence-acad-west-north",
    style: "academy_wrought_iron",
    x: -52.8,
    z: -30.6,
    length: 15.2,
    axis: "z",
    endPillars: true,
  },
  {
    id: "fence-acad-west-south",
    style: "academy_wrought_iron",
    x: -52.8,
    z: -12.6,
    length: 10.8,
    axis: "z",
    endPillars: true,
  },
  // Mặt trước khuôn viên Học Viện (chừa cổng lớn rộng 8.4m từ x = -28.2 đến -19.8 trước cửa chính!)
  {
    id: "fence-acad-front-left",
    style: "academy_wrought_iron",
    x: -40.5,
    z: -6.9,
    length: 24.6,
    axis: "x",
    endPillars: true,
  },
  {
    id: "fence-acad-front-right",
    style: "academy_wrought_iron",
    x: -14.8,
    z: -6.9,
    length: 10.0,
    axis: "x",
    endPillars: true,
  },
  {
    id: "fence-acad-east-courtyard",
    style: "academy_wrought_iron",
    x: -9.8,
    z: -22.5,
    length: 31.0,
    axis: "z",
    endPillars: true,
  },

  // --- Hàng rào gỗ trắng & bồn hoa quanh Công Viên Hồ Cá Koi (Tây-Nam) ---
  {
    id: "fence-park-west-north",
    style: "garden_white_picket",
    x: -52.4,
    z: 15.2,
    length: 11.6,
    axis: "z",
    endPillars: true,
  },
  {
    id: "fence-park-west-south",
    style: "garden_white_picket",
    x: -52.4,
    z: 32.8,
    length: 12.8,
    axis: "z",
    endPillars: true,
  },
  {
    id: "fence-park-south-left",
    style: "garden_white_picket",
    x: -43.2,
    z: 39.2,
    length: 18.4,
    axis: "x",
    endPillars: true,
  },
  {
    id: "fence-park-south-right",
    style: "garden_white_picket",
    x: -22.5,
    z: 39.2,
    length: 11.0,
    axis: "x",
    endPillars: true,
  },

  // --- Bờ tường gạch thấp + cây xanh cắt tỉa sau Khu Arcade & Triển Lãm ---
  {
    id: "fence-east-campus-north",
    style: "urban_brick_hedge",
    x: 30.2,
    z: -38.2,
    length: 43.2,
    axis: "x",
    endPillars: true,
  },
];

export const CITY_PERIMETER_FENCE_COLLIDERS: AABB[] =
  CITY_PERIMETER_FENCE_SEGMENTS.map((seg) =>
    seg.axis === "x"
      ? {
          id: `col-${seg.id}`,
          minX: seg.x - seg.length / 2,
          maxX: seg.x + seg.length / 2,
          minZ: seg.z - 0.28,
          maxZ: seg.z + 0.28,
        }
      : {
          id: `col-${seg.id}`,
          minX: seg.x - 0.28,
          maxX: seg.x + 0.28,
          minZ: seg.z - seg.length / 2,
          maxZ: seg.z + seg.length / 2,
        }
  );

// ============================================================================
// 2. TÒA NHÀ CAO TẦNG (3 TẦNG ĐI BỘ) & TRUNG TÂM THƯƠNG MẠI (2 TẦNG ĐI BỘ)
// ============================================================================

export type WalkableBuildingId = "grand_mall" | "highrise_tower" | "luma_mart";

export const BUILDING_FLOOR_HEIGHT_M = 4.4;

export interface BuildingFloorOption {
  floorIndex: 1 | 2 | 3;
  y: number;
  shortLabel: string;
  title: string;
  desc: string;
  landingX: number;
  landingZ: number;
  landingYaw: number;
}

export interface BuildingElevatorDef {
  id: "elevator-mall" | "elevator-skytower";
  buildingId: "grand_mall" | "highrise_tower";
  buildingName: string;
  emoji: string;
  x: number;
  z: number;
  accentHex: string;
  floors: BuildingFloorOption[];
}

export const CITY_BUILDING_ELEVATORS: BuildingElevatorDef[] = [
  {
    id: "elevator-mall",
    buildingId: "grand_mall",
    buildingName: "Trung Tâm Thương Mại CodeLuma Plaza",
    emoji: "🏬",
    x: 65.0,
    z: -63.6,
    accentHex: "#EC4899",
    floors: [
      {
        floorIndex: 1,
        y: 0.0,
        shortLabel: "Tầng 1 (1F)",
        title: "Sảnh Cẩm Thạch · Công Nghệ · Thời Trang & Sách",
        desc: "LumaStore Apple/AI · CodeStyle Boutique · Hiệu sách & Giếng trời",
        landingX: 65.0,
        landingZ: -61.2,
        landingYaw: 0,
      },
      {
        floorIndex: 2,
        y: 4.4,
        shortLabel: "Tầng 2 (2F)",
        title: "Rạp Chiếu Phim CGV · Trà Sữa & Ban Công Giếng Trời",
        desc: "Màn chiếu phim lớn · Ghế VIP · Quầy Bắp rang bơ & Sky Boba",
        landingX: 65.0,
        landingZ: -61.8,
        landingYaw: 0,
      },
    ],
  },
  {
    id: "elevator-skytower",
    buildingId: "highrise_tower",
    buildingName: "Tòa Tháp Cao Tầng CodeLuma SkyTower",
    emoji: "🏙️",
    x: -71.0,
    z: -63.6,
    accentHex: "#0EA5E9",
    floors: [
      {
        floorIndex: 1,
        y: 0.0,
        shortLabel: "Tầng Trệt (1F)",
        title: "Đại Sảnh Lễ Tân Đá Granite & Cầu Thang Bộ",
        desc: "Quầy Lễ tân · Sofa tiếp khách · Cổng an ninh & Thang máy kính",
        landingX: -71.0,
        landingZ: -61.2,
        landingYaw: 0,
      },
      {
        floorIndex: 2,
        y: 4.4,
        shortLabel: "Tầng 2 (2F)",
        title: "Văn Phòng Startup Công Nghệ & Phòng Họp AI",
        desc: "Bàn lập trình mở VS Code trên tầng cao · Máy pha Espresso",
        landingX: -71.0,
        landingZ: -61.2,
        landingYaw: 0,
      },
      {
        floorIndex: 3,
        y: 8.8,
        shortLabel: "Tầng Thượng (3F)",
        title: "Sân Thượng Skydeck · Vườn Treo & Đài Ngắm Cảnh 360°",
        desc: "Ngắm toàn cảnh 18 Khu phố & Biển Đảo từ độ cao 8.8m!",
        landingX: -71.0,
        landingZ: -61.2,
        landingYaw: 0,
      },
    ],
  },
];

export const CITY_ELEVATOR_BY_ID: Record<
  BuildingElevatorDef["id"],
  BuildingElevatorDef
> = Object.fromEntries(
  CITY_BUILDING_ELEVATORS.map((e) => [e.id, e])
) as Record<BuildingElevatorDef["id"], BuildingElevatorDef>;

// ============================================================================
// 3. CÁC GIAN HÀNG & QUẦY TƯƠNG TÁC TRONG TTTM, TÒA CAO ỐC & CỬA HÀNG 24/7
// ============================================================================

export type MallStoreActionKind =
  | "open_avatar_studio"
  | "open_vscode_ide"
  | "shop_items";

export interface MallShopOfferItem {
  id: string;
  emoji: string;
  name: string;
  priceCoins: number;
  propKind: GrabbablePropKind;
  desc: string;
  toast: string;
}

export interface CityIndoorStoreDef {
  id: string;
  buildingId: WalkableBuildingId;
  floorIndex: 1 | 2 | 3;
  floorY: number;
  emoji: string;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  accentHex: string;
  actionKind: MallStoreActionKind;
  offers: MallShopOfferItem[];
}

export const CITY_INDOOR_STORES: CityIndoorStoreDef[] = [
  // --- TRUNG TÂM THƯƠNG MẠI CODELUMA PLAZA (TẦNG 1 & TẦNG 2) ---
  {
    id: "mall-lumastore",
    buildingId: "grand_mall",
    floorIndex: 1,
    floorY: 0.0,
    emoji: "💻",
    name: "LumaStore — Thế Giới Laptop & Robot AI",
    subtitle: "Tầng 1 · Trung Tâm Thương Mại",
    x: 51.5,
    z: -59.5,
    accentHex: "#38BDF8",
    actionKind: "shop_items",
    offers: [
      {
        id: "offer-macbook-luma",
        emoji: "💻",
        name: "Laptop CodeLuma Air M4 (Dùng thử miễn phí)",
        priceCoins: 0,
        propKind: "laptop",
        desc: "Siêu mỏng nhẹ, cầm đi khắp Trung tâm thương mại hoặc ngồi bàn Cafe mở code!",
        toast: "💻 Đã nhận Laptop CodeLuma Air M4 trên tay!",
      },
      {
        id: "offer-ai-bot",
        emoji: "🤖",
        name: "Robot Trợ Lý Lập Trình Mini",
        priceCoins: 10,
        propKind: "robot_mini",
        desc: "Robot AI đáng yêu phát sáng mắt LED xanh dương!",
        toast: "🤖 Đã rinh 1 chú Robot AI Mini từ LumaStore!",
      },
      {
        id: "offer-trophy",
        emoji: "🏆",
        name: "Cúp Vàng Sáng Tạo Công Nghệ",
        priceCoins: 15,
        propKind: "trophy",
        desc: "Chiếc cúp mạ vàng danh giá để chụp ảnh kỷ niệm cùng nhóm!",
        toast: "🏆 Đã cầm Cúp Vàng Sáng Tạo Công Nghệ lấp lánh!",
      },
    ],
  },
  {
    id: "mall-fashion",
    buildingId: "grand_mall",
    floorIndex: 1,
    floorY: 0.0,
    emoji: "👗",
    name: "CodeStyle Boutique — Thời Trang & Sneaker",
    subtitle: "Tầng 1 · Thử đồ Avatar 3D trực tiếp",
    x: 78.5,
    z: -47.2,
    accentHex: "#EC4899",
    actionKind: "open_avatar_studio",
    offers: [],
  },
  {
    id: "mall-bookstore",
    buildingId: "grand_mall",
    floorIndex: 1,
    floorY: 0.0,
    emoji: "📚",
    name: "Nhà Sách Tri Thức & Góc Truyện Tranh",
    subtitle: "Tầng 1 · Sách hay & Quà lưu niệm",
    x: 51.5,
    z: -46.8,
    accentHex: "#10B981",
    actionKind: "shop_items",
    offers: [
      {
        id: "offer-algo-book",
        emoji: "📘",
        name: "Sách Bí Kíp Thuật Toán Minh Họa (Miễn phí)",
        priceCoins: 0,
        propKind: "book_algo",
        desc: "Sách bìa cứng in màu trực quan giúp nắm chắc Python, Web & Scratch!",
        toast: "📘 Bạn vừa mượn cuốn Bí Kíp Thuật Toán từ Nhà Sách TTTM!",
      },
      {
        id: "offer-rubber-duck",
        emoji: "🦆",
        name: "Vịt Vàng Debug Gỡ Lỗi Thần Thánh",
        priceCoins: 0,
        propKind: "rubber_duck",
        desc: "Kể code cho Vịt Vàng nghe là tự phát hiện ra Bug ngay!",
        toast: "🦆 Quác quác! Đã nhận Vịt Vàng Debug trên tay!",
      },
    ],
  },
  {
    id: "mall-cinema",
    buildingId: "grand_mall",
    floorIndex: 2,
    floorY: 4.4,
    emoji: "🍿",
    name: "Rạp Chiếu Phim CGV CodeLuma & Sky Boba",
    subtitle: "Tầng 2 · TTTM (Cao độ +4.4m)",
    x: 51.5,
    z: -50.5,
    accentHex: "#F59E0B",
    actionKind: "shop_items",
    offers: [
      {
        id: "offer-cinema-combo",
        emoji: "🧋",
        name: "Trà Sữa Kem Phô Mai Xem Phim (Miễn phí)",
        priceCoins: 0,
        propKind: "boba_cup",
        desc: "Cầm ly Trà sữa mát lạnh ngồi ghế VIP Tầng 2 thưởng thức phim hoạt hình 3D!",
        toast: "🍿 Đã nhận Trà Sữa Xem Phim — ngồi vào ghế đỏ VIP thưởng thức nhé!",
      },
      {
        id: "offer-cinema-burger",
        emoji: "🍔",
        name: "Combo Burger Phô Mai Rạp Phim",
        priceCoins: 8,
        propKind: "burger_box",
        desc: "Hộp Burger nóng sốt thơm lừng tại khu Food Court Tầng 2!",
        toast: "🍔 Đã nhận Combo Burger Phô Mai tại Tầng 2 TTTM!",
      },
    ],
  },

  // --- TÒA THÁP CAO TẦNG SKYTOWER (TẦNG 2 & SÂN THƯỢNG TẦNG 3) ---
  {
    id: "skytower-coworking",
    buildingId: "highrise_tower",
    floorIndex: 2,
    floorY: 4.4,
    emoji: "💻",
    name: " Trạm Lập Trình Startup AI — Tầng 2 SkyTower",
    subtitle: "Tầng 2 · Mở VS Code lập trình trên cao ốc",
    x: -71.0,
    z: -51.5,
    accentHex: "#0EA5E9",
    actionKind: "open_vscode_ide",
    offers: [],
  },
  {
    id: "skytower-skydeck",
    buildingId: "highrise_tower",
    floorIndex: 3,
    floorY: 8.8,
    emoji: "🌇",
    name: "Quầy Sky Lounge & Đài Ngắm Toàn Thành Phố",
    subtitle: "Sân Thượng Tầng 3 · Cao độ +8.8m",
    x: -71.0,
    z: -48.5,
    accentHex: "#A855F7",
    actionKind: "shop_items",
    offers: [
      {
        id: "offer-sky-coffee",
        emoji: "☕",
        name: "Cacao Kem Sữa Ngắm Hoàng Hôn Tầng Thượng (0 Xu)",
        priceCoins: 0,
        propKind: "coffee_cup",
        desc: "Thưởng thức đồ uống ấm áp trên đỉnh Tòa Tháp SkyTower cao 8.8m!",
        toast: "🌇 Đã nhận Cacao Kem Sữa trên Sân Thượng SkyTower!",
      },
      {
        id: "offer-sky-coconut",
        emoji: "🥥",
        name: "Mocktail Dừa Nhiệt Đới Skydeck",
        priceCoins: 5,
        propKind: "coconut_drink",
        desc: "Vừa nhâm nhi dừa mát lạnh vừa phóng tầm mắt ra biển Hoàng Sa – Trường Sa!",
        toast: "🥥 Đã nhận Mocktail Dừa Nhiệt Đới trên đỉnh SkyTower!",
      },
    ],
  },

  // --- KHU TIỆN ÍCH PHỐ NAM: CỬA HÀNG TIỆN LỢI 24/7 & TIỆM BÁNH PHÁP ---
  {
    id: "lumamart-247",
    buildingId: "luma_mart",
    floorIndex: 1,
    floorY: 0.0,
    emoji: "🏪",
    name: "Cửa Hàng Tiện Lợi 24/7 LumaMart",
    subtitle: "Mở cửa suốt ngày đêm · Đi thẳng vào trong chọn món",
    x: -25.8,
    z: 71.8,
    accentHex: "#10B981",
    actionKind: "shop_items",
    offers: [
      {
        id: "offer-247-banhmi",
        emoji: "🥖",
        name: "Bánh Mì Kẹp Nóng Lò Vi Sóng 24/7 (0 Xu)",
        priceCoins: 0,
        propKind: "banh_mi",
        desc: "Nướng giòn thơm phức ngay tại quầy thu ngân LumaMart 24h!",
        toast: "🏪 Ting! Cửa hàng 24/7 vừa hâm nóng 1 ổ Bánh Mì cho bạn!",
      },
      {
        id: "offer-247-drink",
        emoji: "🥤",
        name: "Trà Chanh Mát Lạnh Tủ Kính",
        priceCoins: 0,
        propKind: "sugarcane_cup",
        desc: "Lấy thẳng từ tủ mát phát sáng trong cửa hàng tiện lợi!",
        toast: "🥤 Đã lấy 1 ly Trà Chanh mát lạnh từ tủ kính LumaMart!",
      },
      {
        id: "offer-247-burger",
        emoji: "🍔",
        name: "Cơm Nắm & Burger Tiện Lợi",
        priceCoins: 5,
        propKind: "burger_box",
        desc: "Bữa xế gọn nhẹ nạp nhanh năng lượng dạo biển!",
        toast: "🍔 Đã mua phần Burger Tiện Lợi tại LumaMart 24/7!",
      },
    ],
  },
  {
    id: "maison-bakery",
    buildingId: "luma_mart",
    floorIndex: 1,
    floorY: 0.0,
    emoji: "🥐",
    name: "Tiệm Bánh Ngọt Pháp Maison Bakery",
    subtitle: "Bánh sừng bò bơ Pháp · Trà chiều vỉa hè",
    x: -13.8,
    z: 68.2,
    accentHex: "#F43F5E",
    actionKind: "shop_items",
    offers: [
      {
        id: "offer-bakery-icecream",
        emoji: "🍦",
        name: "Kem Gelato Vani Pháp (Miễn phí)",
        priceCoins: 0,
        propKind: "ice_cream",
        desc: "Kem Gelato mịn mượt thơm hương vani từ tiệm bánh Pháp!",
        toast: "🥐 Maison Bakery gửi tặng bạn 1 cây Kem Gelato Vani!",
      },
      {
        id: "offer-bakery-coffee",
        emoji: "☕",
        name: "Sô-cô-la Nóng & Bánh Sừng Bò",
        priceCoins: 6,
        propKind: "coffee_cup",
        desc: "Ngồi bàn sắt mỹ thuật dưới mái hiên sọc hồng thưởng thức trà chiều!",
        toast: "☕ Đã nhận ly Sô-cô-la Nóng thơm lừng từ Maison Bakery!",
      },
    ],
  },
];

export const CITY_INDOOR_STORE_BY_ID: Record<string, CityIndoorStoreDef> =
  Object.fromEntries(CITY_INDOOR_STORES.map((s) => [s.id, s]));

/** Ghế ngồi thật ở Tầng 2 Rạp Phim TTTM (+4.4m), Văn phòng Tầng 2 & Sân Thượng Tầng 3 SkyTower (+8.8m)! */
export const MULTI_FLOOR_BUILDING_SEATS: SeatSlot[] = [
  // Ghế VIP Đỏ tại Rạp Phim Tầng 2 Trung Tâm Thương Mại (y = 4.45)
  {
    id: "seat-mall-cinema-1",
    kind: "audience",
    label: "Ghế VIP Rạp Chiếu Phim TTTM #1 (Tầng 2)",
    x: 49.0,
    y: 4.45,
    z: -53.2,
    yaw: Math.PI,
  },
  {
    id: "seat-mall-cinema-2",
    kind: "audience",
    label: "Ghế VIP Rạp Chiếu Phim TTTM #2 (Tầng 2)",
    x: 51.2,
    y: 4.45,
    z: -53.2,
    yaw: Math.PI,
  },
  {
    id: "seat-mall-cinema-3",
    kind: "audience",
    label: "Ghế VIP Rạp Chiếu Phim TTTM #3 (Tầng 2)",
    x: 53.4,
    y: 4.45,
    z: -53.2,
    yaw: Math.PI,
  },
  // Ghế Bàn Lập Trình Tầng 2 SkyTower (y = 4.45)
  {
    id: "seat-tower-2f-1",
    kind: "sofa",
    label: "Bàn Startup Công Nghệ #1 · Tầng 2 SkyTower",
    x: -74.5,
    y: 4.45,
    z: -52.0,
    yaw: Math.PI,
  },
  {
    id: "seat-tower-2f-2",
    kind: "sofa",
    label: "Bàn Startup Công Nghệ #2 · Tầng 2 SkyTower",
    x: -67.5,
    y: 4.45,
    z: -52.0,
    yaw: Math.PI,
  },
  // Ghế Lounge Ngắm Biển trên Sân Thượng Tầng 3 SkyTower (y = 8.85)
  {
    id: "seat-tower-3f-1",
    kind: "sofa",
    label: "Ghế Lounge Sân Thượng SkyTower #1 (Tầng 3)",
    x: -76.5,
    y: 8.85,
    z: -46.2,
    yaw: 0,
  },
  {
    id: "seat-tower-3f-2",
    kind: "sofa",
    label: "Ghế Lounge Sân Thượng SkyTower #2 (Tầng 3)",
    x: -65.5,
    y: 8.85,
    z: -46.2,
    yaw: 0,
  },
];

// ============================================================================
// 4. ĐỘNG CƠ VẬT LÝ ĐA TẦNG (THANG CUỐN · CẦU THANG BỘ · SÀN TẦNG 2/3 & COLLIDERS)
// ============================================================================

export interface MultiFloorEvalResult {
  buildingId: WalkableBuildingId | null;
  floorIndex: 1 | 2 | 3;
  floorY: number;
  onRamp: boolean;
  /** Vận tốc trượt nhẹ hỗ trợ khi đứng trên thang cuốn đi lên ở TTTM */
  escalatorBoostVz: number;
}

/** Kiểm tra xem tọa độ (x, z) có đang nằm bên trong lòng một tòa nhà nhiều tầng hay không. */
export function detectContainingBuilding(
  x: number,
  z: number
): WalkableBuildingId | null {
  if (x >= 45.0 && x <= 85.0 && z >= -66.0 && z <= -42.0) {
    return "grand_mall";
  }
  if (x >= -85.0 && x <= -57.0 && z >= -66.0 && z <= -42.0) {
    return "highrise_tower";
  }
  if (x >= -31.2 && x <= -20.2 && z >= 65.4 && z <= 74.6) {
    return "luma_mart";
  }
  return null;
}

/**
 * Tính toán độ cao mặt sàn `floorY` chính xác 60 FPS khi di chuyển trong:
 * - 🏬 Trung Tâm Thương Mại 2 Tầng (`y = 0` → Thang cuốn `x ∈ [73.3..77.5], z ∈ [-60.5..-51.5]` → `y = 4.4m`)
 * - 🏙️ Tòa Tháp Cao Tầng 3 Tầng (`y = 0` → Cầu thang 1 `x ∈ [-83.9..-80.1]` → `y = 4.4m` → Cầu thang 2 `x ∈ [-61.5..-57.7]` → `y = 8.8m`)
 */
export function evaluateMultiFloorElevation(
  x: number,
  z: number,
  currentY: number
): MultiFloorEvalResult {
  const bId = detectContainingBuilding(x, z);
  if (!bId || bId === "luma_mart") {
    return {
      buildingId: bId,
      floorIndex: 1,
      floorY: 0,
      onRamp: false,
      escalatorBoostVz: 0,
    };
  }

  if (bId === "grand_mall") {
    // 1) Dải Thang cuốn Đôi 3D nối Tầng 1 (z = -51.5, y = 0) -> Tầng 2 (z = -60.5, y = 4.4)
    const inEscalatorX = x >= 73.25 && x <= 77.55;
    const inEscalatorZ = z >= -60.65 && z <= -51.35;
    if (inEscalatorX && inEscalatorZ && currentY < 5.2) {
      const t = Math.max(0, Math.min(1, (-51.5 - z) / 9.0));
      const rampY = t * BUILDING_FLOOR_HEIGHT_M;
      // Chỉ bám vào dốc thang cuốn nếu người chơi bước từ chân thang hoặc từ đỉnh thang xuống (không nhảy xuyên ngang!)
      if (Math.abs(currentY - rampY) <= 1.85 || currentY >= rampY) {
        return {
          buildingId: "grand_mall",
          floorIndex: rampY >= 2.2 ? 2 : 1,
          floorY: rampY,
          onRamp: true,
          // Làn bên phải (x >= 75.4) là thang cuốn đi lên có lực trượt êm -0.85 m/s hỗ trợ!
          escalatorBoostVz: x >= 75.4 && t < 0.98 ? -0.85 : 0,
        };
      }
    }

    // 2) Sàn Tầng 2 chữ U bao quanh Giếng Trời TTTM (cao độ y = 4.4m)
    const onMall2FSlab =
      z <= -60.35 || x <= 58.65 || (x >= 77.65 && z <= -42.4);
    if (onMall2FSlab && currentY >= 2.25) {
      return {
        buildingId: "grand_mall",
        floorIndex: 2,
        floorY: BUILDING_FLOOR_HEIGHT_M,
        onRamp: false,
        escalatorBoostVz: 0,
      };
    }

    return {
      buildingId: "grand_mall",
      floorIndex: 1,
      floorY: 0,
      onRamp: false,
      escalatorBoostVz: 0,
    };
  }

  // --- TÒA THÁP CAO TẦNG SKYTOWER (3 TẦNG: 0m · 4.4m · 8.8m) ---
  // 1) Cầu thang Đợt 2 (Cánh Đông: nối Tầng 2 z = -49.5, y = 4.4 -> Tầng Thượng 3F z = -59.5, y = 8.8)
  const inFlight2 =
    x >= -61.55 && x <= -57.65 && z >= -59.65 && z <= -49.35;
  if (inFlight2 && currentY >= 2.6) {
    const t2 = Math.max(0, Math.min(1, (-49.5 - z) / 10.0));
    const ramp2Y = BUILDING_FLOOR_HEIGHT_M + t2 * BUILDING_FLOOR_HEIGHT_M;
    if (Math.abs(currentY - ramp2Y) <= 1.95 || currentY >= ramp2Y) {
      return {
        buildingId: "highrise_tower",
        floorIndex: ramp2Y >= 6.6 ? 3 : 2,
        floorY: ramp2Y,
        onRamp: true,
        escalatorBoostVz: 0,
      };
    }
  }

  // 2) Sân Thượng Skydeck Tầng 3 (y = 8.8m — toàn mặt sàn trừ ô giếng cầu thang Đợt 2)
  const inFlight2Void =
    x >= -61.45 && x <= -57.75 && z >= -59.3 && z <= -49.45;
  if (!inFlight2Void && currentY >= 6.65) {
    return {
      buildingId: "highrise_tower",
      floorIndex: 3,
      floorY: BUILDING_FLOOR_HEIGHT_M * 2,
      onRamp: false,
      escalatorBoostVz: 0,
    };
  }

  // 3) Cầu thang Đợt 1 (Cánh Tây: nối Tầng 1 z = -49.5, y = 0 -> Tầng 2 z = -59.5, y = 4.4)
  const inFlight1 =
    x >= -83.95 && x <= -80.05 && z >= -59.65 && z <= -49.35;
  if (inFlight1 && currentY < 6.4) {
    const t1 = Math.max(0, Math.min(1, (-49.5 - z) / 10.0));
    const ramp1Y = t1 * BUILDING_FLOOR_HEIGHT_M;
    if (Math.abs(currentY - ramp1Y) <= 1.95 || currentY >= ramp1Y) {
      return {
        buildingId: "highrise_tower",
        floorIndex: ramp1Y >= 2.2 ? 2 : 1,
        floorY: ramp1Y,
        onRamp: true,
        escalatorBoostVz: 0,
      };
    }
  }

  // 4) Sàn Tầng 2 Văn Phòng Công Nghệ (y = 4.4m — toàn mặt sàn trừ ô giếng cầu thang Đợt 1)
  const inFlight1Void =
    x >= -83.85 && x <= -80.15 && z >= -59.3 && z <= -49.45;
  if (!inFlight1Void && currentY >= 2.25) {
    return {
      buildingId: "highrise_tower",
      floorIndex: 2,
      floorY: BUILDING_FLOOR_HEIGHT_M,
      onRamp: false,
      escalatorBoostVz: 0,
    };
  }

  return {
    buildingId: "highrise_tower",
    floorIndex: 1,
    floorY: 0,
    onRamp: false,
    escalatorBoostVz: 0,
  };
}

// --- HỘP VA CHẠM TƯỜNG BAO & LAN CAN AN TOÀN THEO TỪNG TẦNG ---

/** Tường Tầng 1 (chừa rộng các ô cửa kính cảm biến tự động mở 4 hướng và chân cầu thang/thang cuốn). */
export const GROUND_FLOOR_NEW_BUILDING_COLLIDERS: AABB[] = [
  // 1) Tường bao & Quầy nội thất Tầng 1 Trung Tâm Thương Mại (x ∈ [45..85], z ∈ [-66..-42])
  // Mặt Nam (chừa Cổng Chính Nam rộng 6.0m: x ∈ [62.0..68.0])
  { id: "mall-1f-south-l", minX: 44.6, maxX: 62.0, minZ: -42.4, maxZ: -41.6 },
  { id: "mall-1f-south-r", minX: 68.0, maxX: 85.4, minZ: -42.4, maxZ: -41.6 },
  // Mặt Bắc (chừa 2 Cổng Phố Biển Bắc rộng 5.0m đối xứng 2 bên Thang máy kính: x ∈ [57.4..62.4] & x ∈ [67.6..72.6])
  { id: "mall-1f-north-w", minX: 44.6, maxX: 57.4, minZ: -66.4, maxZ: -65.6 },
  { id: "mall-1f-north-c", minX: 62.4, maxX: 67.6, minZ: -66.4, maxZ: -65.6 },
  { id: "mall-1f-north-e", minX: 72.6, maxX: 85.4, minZ: -66.4, maxZ: -65.6 },
  // Mặt Đông (chừa Cổng Phố Đèn Lồng rộng 5.2m: z ∈ [-56.6..-51.4])
  { id: "mall-1f-east-n", minX: 84.6, maxX: 85.4, minZ: -66.4, maxZ: -56.6 },
  { id: "mall-1f-east-s", minX: 84.6, maxX: 85.4, minZ: -51.4, maxZ: -41.6 },
  // Mặt Tây (chừa Cổng Phố Carnival rộng 5.2m: z ∈ [-56.6..-51.4])
  { id: "mall-1f-west-n", minX: 44.6, maxX: 45.4, minZ: -66.4, maxZ: -56.6 },
  { id: "mall-1f-west-s", minX: 44.6, maxX: 45.4, minZ: -51.4, maxZ: -41.6 },
  // Thành tay vịn 2 bên Thang cuốn Tầng 1 (chỉ mở chân thang tại z = -51.5!)
  { id: "mall-esc-rail-l", minX: 72.9, maxX: 73.38, minZ: -60.6, maxZ: -51.4 },
  { id: "mall-esc-rail-r", minX: 77.42, maxX: 77.9, minZ: -60.6, maxZ: -51.4 },
  // Bàn trưng bày & quầy nội thất Tầng 1 TTTM (không đi xuyên bàn quầy / thang máy!)
  { id: "mall-1f-fountain", minX: 63.5, maxX: 66.5, minZ: -54.0, maxZ: -51.0 },
  { id: "mall-1f-elev-shaft", minX: 63.4, maxX: 66.6, minZ: -64.9, maxZ: -62.5 },
  { id: "mall-1f-luma-t1", minX: 47.7, maxX: 50.9, minZ: -60.2, maxZ: -58.8 },
  { id: "mall-1f-luma-t2", minX: 52.1, maxX: 55.3, minZ: -60.2, maxZ: -58.8 },
  { id: "mall-1f-bookshelves", minX: 48.2, maxX: 54.8, minZ: -48.5, maxZ: -47.5 },
  { id: "mall-1f-book-counter", minX: 49.8, maxX: 53.2, minZ: -46.8, maxZ: -45.6 },
  { id: "mall-1f-boutique-podium", minX: 76.6, maxX: 80.4, minZ: -49.0, maxZ: -45.4 },

  // 2) Tường bao & Nội thất Tầng 1 Tòa Tháp Cao Tầng SkyTower (x ∈ [-85..-57], z ∈ [-66..-42])
  // Mặt Nam (chừa Cổng Chính Nam rộng 5.6m: x ∈ [-73.8..-68.2])
  { id: "tower-1f-south-l", minX: -85.4, maxX: -73.8, minZ: -42.4, maxZ: -41.6 },
  { id: "tower-1f-south-r", minX: -68.2, maxX: -56.6, minZ: -42.4, maxZ: -41.6 },
  // Mặt Bắc (chừa Cổng Phố Biển Bắc rộng 5.2m: x ∈ [-68.2..-63.0]) & Mặt Tây
  { id: "tower-1f-north-w", minX: -85.4, maxX: -68.2, minZ: -66.4, maxZ: -65.6 },
  { id: "tower-1f-north-e", minX: -63.0, maxX: -56.6, minZ: -66.4, maxZ: -65.6 },
  { id: "tower-1f-west", minX: -85.4, maxX: -84.6, minZ: -66.4, maxZ: -41.6 },
  // Mặt Đông (chừa Cổng Quảng Trường Đông rộng 5.2m: z ∈ [-56.6..-51.4])
  { id: "tower-1f-east-n", minX: -57.4, maxX: -56.6, minZ: -66.4, maxZ: -56.6 },
  { id: "tower-1f-east-s", minX: -57.4, maxX: -56.6, minZ: -51.4, maxZ: -41.6 },
  // Thành cầu thang Đợt 1 trên Tầng 1 (chừa chân thang tại z = -49.5), Quầy Lễ tân & Thang máy
  { id: "tower-st1-rail-r", minX: -80.18, maxX: -79.65, minZ: -59.6, maxZ: -49.4 },
  { id: "tower-1f-reception", minX: -73.7, maxX: -68.3, minZ: -53.2, maxZ: -51.8 },
  { id: "tower-1f-elev-shaft", minX: -72.7, maxX: -69.3, minZ: -64.9, maxZ: -62.5 },

  // 3) Cửa Hàng Tiện Lợi 24/7 LumaMart (x ∈ [-31..-20.4], z ∈ [65.5..74.5], cửa Bắc x ∈ [-27.6..-23.8])
  // & Tiệm Bánh Pháp Maison Bakery (x ∈ [-19.2..-9.2], z ∈ [69.2..74.5])
  { id: "mart-north-l", minX: -31.3, maxX: -27.6, minZ: 65.15, maxZ: 65.9 },
  { id: "mart-north-r", minX: -23.8, maxX: -20.1, minZ: 65.15, maxZ: 65.9 },
  { id: "mart-south", minX: -31.3, maxX: -20.1, minZ: 74.0, maxZ: 74.85 },
  { id: "mart-west", minX: -31.35, maxX: -30.55, minZ: 65.2, maxZ: 74.8 },
  { id: "mart-east", minX: -20.85, maxX: -20.05, minZ: 65.2, maxZ: 74.8 },
  { id: "mart-fridges", minX: -30.6, maxX: -20.8, minZ: 73.3, maxZ: 74.4 },
  { id: "mart-counter", minX: -27.6, maxX: -24.0, minZ: 70.6, maxZ: 71.8 },
  { id: "bakery-building", minX: -19.2, maxX: -9.2, minZ: 69.1, maxZ: 74.5 },
];

/** Lan can kính & Tường bao Tầng 2 (áp dụng khi 2.2 <= y < 6.6 — khối đặc chống xuyên & chống rơi khỏi Tầng 2 100%!). */
export const SECOND_FLOOR_COLLIDERS: AABB[] = [
  // --- TẦNG 2 TRUNG TÂM THƯƠNG MẠI (4.4m) ---
  { id: "mall-2f-north", minX: 44.0, maxX: 86.0, minZ: -67.2, maxZ: -65.55 },
  { id: "mall-2f-south", minX: 44.0, maxX: 86.0, minZ: -42.45, maxZ: -40.8 },
  { id: "mall-2f-west", minX: 43.8, maxX: 45.4, minZ: -66.5, maxZ: -41.5 },
  { id: "mall-2f-east", minX: 84.6, maxX: 86.2, minZ: -66.5, maxZ: -41.5 },
  // Khối đặc Giếng trời thông tầng TTTM & Thang máy/Màn chiếu Tầng 2
  { id: "mall-2f-atrium-void-w", minX: 58.45, maxX: 73.35, minZ: -60.45, maxZ: -42.2 },
  { id: "mall-2f-atrium-void-s", minX: 58.45, maxX: 77.75, minZ: -51.3, maxZ: -42.2 },
  { id: "mall-2f-esc-r", minX: 77.45, maxX: 77.85, minZ: -60.5, maxZ: -51.3 },
  { id: "mall-2f-elev-shaft", minX: 63.4, maxX: 66.6, minZ: -64.9, maxZ: -62.5 },
  { id: "mall-2f-cinema-screen", minX: 46.8, maxX: 55.6, minZ: -59.3, maxZ: -58.3 },

  // --- TẦNG 2 TÒA THÁP CAO TẦNG SKYTOWER (4.4m) ---
  { id: "tower-2f-north", minX: -86.0, maxX: -56.0, minZ: -67.2, maxZ: -65.55 },
  { id: "tower-2f-south", minX: -86.0, maxX: -56.0, minZ: -42.45, maxZ: -40.8 },
  { id: "tower-2f-west", minX: -86.2, maxX: -84.55, minZ: -66.5, maxZ: -41.5 },
  { id: "tower-2f-east", minX: -57.45, maxX: -55.8, minZ: -66.5, maxZ: -41.5 },
  // Lan can giếng Cầu thang Đợt 1 (chừa đỉnh thang tại z = -59.5 để bước ra/vào!)
  { id: "tower-2f-st1-r", minX: -80.15, maxX: -79.55, minZ: -59.35, maxZ: -49.2 },
  { id: "tower-2f-st1-s", minX: -84.8, maxX: -79.55, minZ: -49.55, maxZ: -48.95 },
  // Thành dẫn vào Cầu thang Đợt 2 đi lên Tầng Thượng 3F + Bàn Startup & Thang máy Tầng 2
  { id: "tower-2f-st2-l", minX: -62.05, maxX: -61.45, minZ: -59.6, maxZ: -49.4 },
  { id: "tower-2f-desk", minX: -75.2, maxX: -66.8, minZ: -52.45, maxZ: -50.55 },
  { id: "tower-2f-elev-shaft", minX: -72.7, maxX: -69.3, minZ: -64.9, maxZ: -62.5 },
];

/** Lan can kính Sân Thượng Tầng 3 SkyTower (áp dụng khi y >= 6.6 — an toàn tuyệt đối trên độ cao 8.8m!). */
export const THIRD_FLOOR_COLLIDERS: AABB[] = [
  { id: "tower-3f-north", minX: -86.0, maxX: -56.0, minZ: -67.2, maxZ: -65.5 },
  { id: "tower-3f-south", minX: -86.0, maxX: -56.0, minZ: -42.5, maxZ: -40.8 },
  { id: "tower-3f-west", minX: -86.2, maxX: -84.5, minZ: -66.5, maxZ: -41.5 },
  { id: "tower-3f-east", minX: -57.5, maxX: -55.8, minZ: -66.5, maxZ: -41.5 },
  // Lan can bảo vệ miệng giếng Cầu thang Đợt 2 + Quầy Sky Bar & Thang máy Tầng 3
  { id: "tower-3f-st2-l", minX: -62.05, maxX: -61.45, minZ: -59.35, maxZ: -49.2 },
  { id: "tower-3f-st2-s", minX: -62.05, maxX: -57.2, minZ: -49.55, maxZ: -48.95 },
  { id: "tower-3f-skybar", minX: -73.2, maxX: -68.8, minZ: -49.15, maxZ: -47.85 },
  { id: "tower-3f-elev-shaft", minX: -72.7, maxX: -69.3, minZ: -64.9, maxZ: -62.5 },
];

/**
 * Trả về danh sách hộp va chạm tầng cao (`2F` hoặc `3F`) khi người chơi đang ở trên tòa nhà cao tầng / TTTM.
 * Trả về `null` khi người chơi đang ở mặt đất (`y < 2.15`), để dùng danh sách `layout.colliders` tầng trệt.
 */
export function getElevatedBuildingCollidersForY(
  x: number,
  z: number,
  y: number
): AABB[] | null {
  const bId = detectContainingBuilding(x, z);
  if (!bId || bId === "luma_mart" || y < 2.15) return null;
  if (bId === "highrise_tower" && y >= 6.6) {
    return THIRD_FLOOR_COLLIDERS;
  }
  return SECOND_FLOOR_COLLIDERS;
}

// ============================================================================
// 5. CỔNG RA/VÀO KIẾN TRÚC & ĐỊNH TUYẾN CLICK-TO-MOVE THÔNG MINH QUA CỬA TÒA NHÀ
// ============================================================================

export type EnclosedCityZoneId =
  | "grand_mall"
  | "highrise_tower"
  | "luma_mart"
  | "academy_main"
  | "academy_lab"
  | "arcade"
  | "expo"
  | "stadium"
  | "pool";

export interface BuildingDoorPortalDef {
  id: string;
  zoneId: EnclosedCityZoneId;
  label: string;
  /** Tọa độ tâm khung cửa để dựng cổng kiến trúc & thảm đón khách 3D */
  doorX: number;
  doorZ: number;
  width: number;
  axis: "x" | "z";
  insideX: number;
  insideZ: number;
  outsideX: number;
  outsideZ: number;
  /** Cửa đóng/mở thủ công (nếu không có thì là cửa kính cảm biến tự động mở 100%) */
  doorId?: CityDoorId;
}

export const BUILDING_ENTRANCE_PORTALS: BuildingDoorPortalDef[] = [
  // --- 🏬 Trung Tâm Thương Mại CodeLuma Plaza (5 cổng cảm biến tự động mở cả 4 hướng Nam · Bắc · Tây · Đông) ---
  {
    id: "portal-mall-south",
    zoneId: "grand_mall",
    label: "🚪 Cổng Chính TTTM (Phía Nam)",
    doorX: 65.0,
    doorZ: -42.0,
    width: 6.0,
    axis: "x",
    insideX: 65.0,
    insideZ: -43.5,
    outsideX: 65.0,
    outsideZ: -40.2,
  },
  {
    id: "portal-mall-north-w",
    zoneId: "grand_mall",
    label: "🚪 Lối Ra Phố Xe Đồ Ăn Bờ Bắc",
    doorX: 59.9,
    doorZ: -66.0,
    width: 5.0,
    axis: "x",
    insideX: 59.9,
    insideZ: -64.4,
    outsideX: 59.9,
    outsideZ: -67.8,
  },
  {
    id: "portal-mall-north-e",
    zoneId: "grand_mall",
    label: "🚪 Lối Ra Phố Xe Đồ Ăn Bờ Bắc",
    doorX: 70.1,
    doorZ: -66.0,
    width: 5.0,
    axis: "x",
    insideX: 70.1,
    insideZ: -64.4,
    outsideX: 70.1,
    outsideZ: -67.8,
  },
  {
    id: "portal-mall-west",
    zoneId: "grand_mall",
    label: "🚪 Cổng Tây · Khu Đu Quay Carnival",
    doorX: 45.0,
    doorZ: -54.0,
    width: 5.2,
    axis: "z",
    insideX: 46.6,
    insideZ: -54.0,
    outsideX: 43.2,
    outsideZ: -54.0,
  },
  {
    id: "portal-mall-east",
    zoneId: "grand_mall",
    label: "🚪 Cổng Đông · Phố Đèn Lồng Hoa Đào",
    doorX: 85.0,
    doorZ: -54.0,
    width: 5.2,
    axis: "z",
    insideX: 83.4,
    insideZ: -54.0,
    outsideX: 86.8,
    outsideZ: -54.0,
  },

  // --- 🏙️ Tòa Tháp Cao Tầng SkyTower (3 cổng cảm biến tự động Nam · Bắc · Đông) ---
  {
    id: "portal-tower-south",
    zoneId: "highrise_tower",
    label: "🚪 Sảnh Chính SkyTower (Phía Nam)",
    doorX: -71.0,
    doorZ: -42.0,
    width: 5.6,
    axis: "x",
    insideX: -71.0,
    insideZ: -43.5,
    outsideX: -71.0,
    outsideZ: -40.2,
  },
  {
    id: "portal-tower-north",
    zoneId: "highrise_tower",
    label: "🚪 Lối Ra Phố Xe Đồ Ăn Bờ Bắc",
    doorX: -65.6,
    doorZ: -66.0,
    width: 5.2,
    axis: "x",
    insideX: -65.6,
    insideZ: -64.4,
    outsideX: -65.6,
    outsideZ: -67.8,
  },
  {
    id: "portal-tower-east",
    zoneId: "highrise_tower",
    label: "🚪 Cổng Đông SkyTower · Khu Carnival",
    doorX: -57.0,
    doorZ: -54.0,
    width: 5.2,
    axis: "z",
    insideX: -58.6,
    insideZ: -54.0,
    outsideX: -55.2,
    outsideZ: -54.0,
  },

  // --- 🏪 Cửa Hàng Tiện Lợi 24/7 LumaMart ---
  {
    id: "portal-mart-north",
    zoneId: "luma_mart",
    label: "🚪 Cửa Cảm Biến LumaMart 24/7",
    doorX: -25.7,
    doorZ: 65.5,
    width: 3.8,
    axis: "x",
    insideX: -25.7,
    insideZ: 67.0,
    outsideX: -25.7,
    outsideZ: 64.0,
  },

  // --- 🏫 Học Viện · Thư Viện/Lab · Arcade · Triển Lãm · Sân Bóng · Hồ Bơi ---
  {
    id: "portal-academy-front",
    zoneId: "academy_main",
    label: "Cửa Kính Tòa Học Viện",
    doorX: -24.0,
    doorZ: -8.8,
    width: 3.4,
    axis: "x",
    insideX: -24.0,
    insideZ: -10.3,
    outsideX: -24.0,
    outsideZ: -5.3,
    doorId: "door-academy",
  },
  {
    id: "portal-academy-lab",
    zoneId: "academy_lab",
    label: "Cửa Trượt Thư Viện & Lab AI",
    doorX: -37.8,
    doorZ: -20.5,
    width: 3.2,
    axis: "z",
    insideX: -39.2,
    insideZ: -20.5,
    outsideX: -36.3,
    outsideZ: -20.5,
    doorId: "door-lab",
  },
  {
    id: "portal-arcade-south",
    zoneId: "arcade",
    label: "Cửa Tự Động Cyber Arcade",
    doorX: 21.0,
    doorZ: -16.2,
    width: 3.4,
    axis: "x",
    insideX: 21.0,
    insideZ: -17.7,
    outsideX: 21.0,
    outsideZ: -14.7,
    doorId: "door-arcade",
  },
  {
    id: "portal-expo-south",
    zoneId: "expo",
    label: "Cổng Kính Sảnh Triển Lãm",
    doorX: 43.5,
    doorZ: -8.8,
    width: 3.4,
    axis: "x",
    insideX: 43.5,
    insideZ: -10.3,
    outsideX: 43.5,
    outsideZ: -7.3,
    doorId: "door-expo",
  },
  {
    id: "portal-stadium-south",
    zoneId: "stadium",
    label: "Cổng Nam Sân Bóng Đá",
    doorX: 0.0,
    doorZ: 35.6,
    width: 4.4,
    axis: "x",
    insideX: 0.0,
    insideZ: 34.1,
    outsideX: 0.0,
    outsideZ: 37.1,
  },
  {
    id: "portal-stadium-north",
    zoneId: "stadium",
    label: "Cổng Bắc Sân Bóng Đá",
    doorX: -3.4,
    doorZ: 16.4,
    width: 3.2,
    axis: "x",
    insideX: -3.4,
    insideZ: 17.9,
    outsideX: -3.4,
    outsideZ: 14.9,
    doorId: "door-stadium",
  },
  {
    id: "portal-pool-east",
    zoneId: "pool",
    label: "Lối Mở Bờ Đông Hồ Bơi",
    doorX: 48.8,
    doorZ: 23.5,
    width: 6.0,
    axis: "z",
    insideX: 47.3,
    insideZ: 23.5,
    outsideX: 50.3,
    outsideZ: 23.5,
  },
  {
    id: "portal-pool-north",
    zoneId: "pool",
    label: "Cổng Gỗ Hồ Bơi Bờ Biển",
    doorX: 26.0,
    doorZ: 9.8,
    width: 3.2,
    axis: "x",
    insideX: 26.0,
    insideZ: 11.3,
    outsideX: 26.0,
    outsideZ: 8.3,
    doorId: "door-pool",
  },
];

const ENCLOSED_ZONE_BOUNDS: Record<
  EnclosedCityZoneId,
  { minX: number; maxX: number; minZ: number; maxZ: number }
> = {
  grand_mall: { minX: 45.0, maxX: 85.0, minZ: -66.0, maxZ: -42.0 },
  highrise_tower: { minX: -85.0, maxX: -57.0, minZ: -66.0, maxZ: -42.0 },
  luma_mart: { minX: -31.2, maxX: -20.2, minZ: 65.4, maxZ: 74.6 },
  academy_lab: { minX: -51.6, maxX: -37.8, minZ: -36.5, maxZ: -8.8 },
  academy_main: { minX: -37.8, maxX: -11.0, minZ: -36.5, maxZ: -8.8 },
  arcade: { minX: 9.0, maxX: 33.0, minZ: -36.5, maxZ: -16.2 },
  expo: { minX: 35.4, maxX: 51.6, minZ: -36.5, maxZ: -8.8 },
  stadium: { minX: -14.8, maxX: 14.8, minZ: 16.4, maxZ: 35.6 },
  pool: { minX: 20.0, maxX: 48.8, minZ: 9.8, maxZ: 37.6 },
};

export function detectEnclosedCityZone(
  x: number,
  z: number
): EnclosedCityZoneId | null {
  for (const [id, b] of Object.entries(ENCLOSED_ZONE_BOUNDS) as [
    EnclosedCityZoneId,
    { minX: number; maxX: number; minZ: number; maxZ: number },
  ][]) {
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) {
      return id;
    }
  }
  return null;
}

const INTERIOR_FURNITURE_BLOCKERS: Record<
  "grand_mall" | "highrise_tower" | "luma_mart",
  AABB[]
> = {
  grand_mall: [
    { id: "b-fountain", minX: 63.5, maxX: 66.5, minZ: -54.0, maxZ: -51.0 },
    { id: "b-elev", minX: 63.4, maxX: 66.6, minZ: -64.9, maxZ: -62.5 },
    { id: "b-esc", minX: 72.9, maxX: 77.9, minZ: -60.6, maxZ: -51.4 },
    { id: "b-luma1", minX: 47.7, maxX: 55.3, minZ: -60.2, maxZ: -58.8 },
    { id: "b-books", minX: 48.2, maxX: 54.8, minZ: -48.5, maxZ: -45.6 },
    { id: "b-fashion", minX: 76.6, maxX: 80.4, minZ: -49.0, maxZ: -45.4 },
  ],
  highrise_tower: [
    { id: "b-tw-recep", minX: -73.7, maxX: -68.3, minZ: -53.2, maxZ: -51.8 },
    { id: "b-tw-elev", minX: -72.7, maxX: -69.3, minZ: -64.9, maxZ: -62.5 },
    { id: "b-tw-st1", minX: -84.0, maxX: -79.65, minZ: -59.6, maxZ: -49.4 },
  ],
  luma_mart: [
    { id: "b-mart-cnt", minX: -27.6, maxX: -24.0, minZ: 70.6, maxZ: 71.8 },
  ],
};

function segmentHitsExpandedBox(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  box: AABB,
  pad: number = 0.56
): boolean {
  const minX = box.minX - pad;
  const maxX = box.maxX + pad;
  const minZ = box.minZ - pad;
  const maxZ = box.maxZ + pad;
  const steps = Math.max(4, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.35));
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const px = ax + (bx - ax) * t;
    const pz = az + (bz - az) * t;
    if (px >= minX && px <= maxX && pz >= minZ && pz <= maxZ) {
      return true;
    }
  }
  return false;
}

function computeInteriorDetourPoints(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  zoneId: EnclosedCityZoneId
): { x: number; z: number }[] {
  if (
    zoneId !== "grand_mall" &&
    zoneId !== "highrise_tower" &&
    zoneId !== "luma_mart"
  ) {
    return [];
  }
  const blockers = INTERIOR_FURNITURE_BLOCKERS[zoneId];
  const bounds = ENCLOSED_ZONE_BOUNDS[zoneId];
  for (const box of blockers) {
    if (!segmentHitsExpandedBox(ax, az, bx, bz, box, 0.52)) continue;
    const pad = 0.85;
    const candidates = [
      { x: box.minX - pad, z: (az + bz) * 0.5 },
      { x: box.maxX + pad, z: (az + bz) * 0.5 },
      { x: (ax + bx) * 0.5, z: box.minZ - pad },
      { x: (ax + bx) * 0.5, z: box.maxZ + pad },
      { x: box.minX - pad, z: box.minZ - pad },
      { x: box.maxX + pad, z: box.minZ - pad },
      { x: box.minX - pad, z: box.maxZ + pad },
      { x: box.maxX + pad, z: box.maxZ + pad },
    ].filter(
      (c) =>
        c.x >= bounds.minX + 0.9 &&
        c.x <= bounds.maxX - 0.9 &&
        c.z >= bounds.minZ + 0.9 &&
        c.z <= bounds.maxZ - 0.9 &&
        !blockers.some(
          (other) =>
            segmentHitsExpandedBox(ax, az, c.x, c.z, other, 0.42) ||
            segmentHitsExpandedBox(c.x, c.z, bx, bz, other, 0.42)
        )
    );
    if (candidates.length > 0) {
      candidates.sort(
        (p1, p2) =>
          Math.hypot(p1.x - ax, p1.z - az) +
          Math.hypot(bx - p1.x, bz - p1.z) -
          (Math.hypot(p2.x - ax, p2.z - az) +
            Math.hypot(bx - p2.x, bz - p2.z))
      );
      return [candidates[0]];
    }
  }
  return [];
}

/**
 * Lập lộ trình Click-to-Move thông minh nhận biết tòa nhà, cửa ra vào 4 hướng & cầu thang/thang cuốn đa tầng:
 * - Đang ở trong TTTM (1F/2F), SkyTower (1F/2F/3F), LumaMart, Học viện, Arcade, Triển lãm... bấm ra ngoài đường:
 *   tự động đi xuống thang cuốn/cầu thang (nếu đang ở tầng cao) rồi bước qua cổng mở gần nhất thay vì đập đầu vào tường!
 * - Đang ở ngoài đường bấm vào bên trong tòa nhà: tự động vòng qua cổng mở gần nhất để đi vào (hoặc dừng ngay trước cửa đóng chờ bấm [E])!
 */
export function planSmartClickWaypoints(params: {
  startX: number;
  startY: number;
  startZ: number;
  targetX: number;
  targetZ: number;
  openDoors?: Partial<Record<CityDoorId, boolean>>;
}): { x: number; z: number }[] {
  const {
    startX,
    startY,
    startZ,
    targetX,
    targetZ,
    openDoors = {},
  } = params;

  const waypoints: { x: number; z: number }[] = [];
  let curX = startX;
  let curZ = startZ;
  let curZone = detectEnclosedCityZone(curX, curZ);
  const targetZone = detectEnclosedCityZone(targetX, targetZ);

  const pushWp = (x: number, z: number) => {
    const prev =
      waypoints.length > 0
        ? waypoints[waypoints.length - 1]
        : { x: curX, z: curZ };
    if (Math.hypot(x - prev.x, z - prev.z) > 0.25) {
      waypoints.push({ x, z });
    }
  };

  // 1) Nếu đang ở Tầng 2/3 của TTTM hoặc SkyTower mà click ra ngoài tòa nhà: tự đi xuống Thang cuốn / Cầu thang bộ trước!
  if (curZone === "grand_mall" && startY >= 2.2 && targetZone !== "grand_mall") {
    if (curX < 62.0 && curZ > -60.5) {
      pushWp(54.0, -61.5);
      pushWp(65.0, -61.4);
    } else if (curX > 77.6 && curZ > -60.5) {
      pushWp(80.5, -61.5);
    } else if (curX < 67.0) {
      pushWp(65.0, -61.4);
    }
    pushWp(75.4, -61.2);
    pushWp(75.4, -50.0);
    curX = 75.4;
    curZ = -50.0;
  } else if (
    curZone === "highrise_tower" &&
    startY >= 2.2 &&
    targetZone !== "highrise_tower"
  ) {
    if (startY >= 6.6) {
      pushWp(-59.6, -60.4);
      pushWp(-59.6, -48.2);
      pushWp(-71.0, -47.2);
      pushWp(-82.0, -60.4);
      pushWp(-82.0, -48.2);
      curX = -82.0;
      curZ = -48.2;
    } else {
      if (curZ > -50.5) {
        pushWp(-77.5, -60.4);
      }
      pushWp(-82.0, -60.4);
      pushWp(-82.0, -48.2);
      curX = -82.0;
      curZ = -48.2;
    }
  }

  // 2) Chuyển tiếp nội bộ Thư viện/Lab AI <-> Phòng máy Học viện (`door-lab`)
  if (curZone === "academy_lab" && targetZone !== "academy_lab") {
    const labPortal = BUILDING_ENTRANCE_PORTALS.find(
      (p) => p.id === "portal-academy-lab"
    )!;
    pushWp(labPortal.insideX, labPortal.insideZ);
    if (!openDoors["door-lab"]) {
      return waypoints.length > 0 ? waypoints : [{ x: labPortal.insideX, z: labPortal.insideZ }];
    }
    pushWp(labPortal.outsideX, labPortal.outsideZ);
    curX = labPortal.outsideX;
    curZ = labPortal.outsideZ;
    curZone = "academy_main";
  }

  // 3) Bước ra khỏi tòa nhà hiện tại (`curZone`) nếu đích đến nằm bên ngoài `curZone`
  if (curZone && curZone !== targetZone) {
    const zonePortals = BUILDING_ENTRANCE_PORTALS.filter(
      (p) => p.zoneId === curZone
    );
    const openPortals = zonePortals.filter(
      (p) => !p.doorId || Boolean(openDoors[p.doorId])
    );

    if (openPortals.length === 0 && zonePortals.length > 0) {
      // Cửa thủ công đang đóng -> đi ngay tới trước cửa bên trong rồi dừng lại gọn gàng chờ bấm [E]!
      const nearestClosed = [...zonePortals].sort(
        (a, b) =>
          Math.hypot(a.insideX - curX, a.insideZ - curZ) -
          Math.hypot(b.insideX - curX, b.insideZ - curZ)
      )[0];
      for (const dp of computeInteriorDetourPoints(
        curX,
        curZ,
        nearestClosed.insideX,
        nearestClosed.insideZ,
        curZone
      )) {
        pushWp(dp.x, dp.z);
      }
      pushWp(nearestClosed.insideX, nearestClosed.insideZ);
      return waypoints.length > 0
        ? waypoints
        : [{ x: nearestClosed.insideX, z: nearestClosed.insideZ }];
    }

    if (openPortals.length > 0) {
      const bestExit = [...openPortals].sort(
        (a, b) =>
          Math.hypot(a.insideX - curX, a.insideZ - curZ) +
          Math.hypot(targetX - a.outsideX, targetZ - a.outsideZ) -
          (Math.hypot(b.insideX - curX, b.insideZ - curZ) +
            Math.hypot(targetX - b.outsideX, targetZ - b.outsideZ))
      )[0];
      for (const dp of computeInteriorDetourPoints(
        curX,
        curZ,
        bestExit.insideX,
        bestExit.insideZ,
        curZone
      )) {
        pushWp(dp.x, dp.z);
      }
      pushWp(bestExit.insideX, bestExit.insideZ);
      pushWp(bestExit.outsideX, bestExit.outsideZ);
      curX = bestExit.outsideX;
      curZ = bestExit.outsideZ;
      curZone = null;
    }
  }

  // 4) Nếu đang ở ngoài đường mà đi xuyên qua khối TTTM hoặc SkyTower tới điểm ngoài đường phía bên kia:
  //    tự đi xuyên sảnh TTTM/SkyTower qua 2 cổng mở hoặc vòng qua góc tòa nhà!
  if (!curZone && !targetZone) {
    for (const bigZone of ["grand_mall", "highrise_tower"] as const) {
      const box = ENCLOSED_ZONE_BOUNDS[bigZone];
      const boxAabb: AABB = { id: bigZone, ...box };
      if (!segmentHitsExpandedBox(curX, curZ, targetX, targetZ, boxAabb, 0.35)) {
        continue;
      }
      const portals = BUILDING_ENTRANCE_PORTALS.filter(
        (p) => p.zoneId === bigZone
      );
      let bestThroughCost = Infinity;
      let bestPair: [BuildingDoorPortalDef, BuildingDoorPortalDef] | null = null;
      for (const pIn of portals) {
        for (const pOut of portals) {
          if (pIn.id === pOut.id) continue;
          const c =
            Math.hypot(pIn.outsideX - curX, pIn.outsideZ - curZ) +
            Math.hypot(pOut.insideX - pIn.insideX, pOut.insideZ - pIn.insideZ) +
            Math.hypot(targetX - pOut.outsideX, targetZ - pOut.outsideZ);
          if (c < bestThroughCost) {
            bestThroughCost = c;
            bestPair = [pIn, pOut];
          }
        }
      }
      const corners = [
        { x: box.minX - 1.6, z: box.minZ - 1.6 },
        { x: box.maxX + 1.6, z: box.minZ - 1.6 },
        { x: box.minX - 1.6, z: box.maxZ + 1.6 },
        { x: box.maxX + 1.6, z: box.maxZ + 1.6 },
      ];
      let bestCornerCost = Infinity;
      let bestCorner: { x: number; z: number } | null = null;
      for (const cn of corners) {
        if (
          segmentHitsExpandedBox(curX, curZ, cn.x, cn.z, boxAabb, 0.2) ||
          segmentHitsExpandedBox(cn.x, cn.z, targetX, targetZ, boxAabb, 0.2)
        ) {
          continue;
        }
        const c =
          Math.hypot(cn.x - curX, cn.z - curZ) +
          Math.hypot(targetX - cn.x, targetZ - cn.z);
        if (c < bestCornerCost) {
          bestCornerCost = c;
          bestCorner = cn;
        }
      }
      if (bestCorner && bestCornerCost <= bestThroughCost + 2.0) {
        pushWp(bestCorner.x, bestCorner.z);
        curX = bestCorner.x;
        curZ = bestCorner.z;
      } else if (bestPair) {
        const [pIn, pOut] = bestPair;
        pushWp(pIn.outsideX, pIn.outsideZ);
        pushWp(pIn.insideX, pIn.insideZ);
        for (const dp of computeInteriorDetourPoints(
          pIn.insideX,
          pIn.insideZ,
          pOut.insideX,
          pOut.insideZ,
          bigZone
        )) {
          pushWp(dp.x, dp.z);
        }
        pushWp(pOut.insideX, pOut.insideZ);
        pushWp(pOut.outsideX, pOut.outsideZ);
        curX = pOut.outsideX;
        curZ = pOut.outsideZ;
      }
    }
  }

  // 5) Bước vào tòa nhà đích (`targetZone`) nếu người chơi click từ bên ngoài vào trong tòa nhà
  if (targetZone && curZone !== targetZone) {
    // Nếu đích là `academy_lab` và đang ở ngoài đường -> vào `academy_main` trước rồi qua `door-lab`!
    if (targetZone === "academy_lab" && curZone !== "academy_main") {
      const acadFront = BUILDING_ENTRANCE_PORTALS.find(
        (p) => p.id === "portal-academy-front"
      )!;
      pushWp(acadFront.outsideX, acadFront.outsideZ);
      if (!openDoors["door-academy"]) {
        return waypoints;
      }
      pushWp(acadFront.insideX, acadFront.insideZ);
      curX = acadFront.insideX;
      curZ = acadFront.insideZ;
      curZone = "academy_main";
    }

    const entryPortals = BUILDING_ENTRANCE_PORTALS.filter(
      (p) => p.zoneId === targetZone
    );
    const openEntryPortals = entryPortals.filter(
      (p) => !p.doorId || Boolean(openDoors[p.doorId])
    );

    if (openEntryPortals.length === 0 && entryPortals.length > 0) {
      const nearestClosed = [...entryPortals].sort(
        (a, b) =>
          Math.hypot(a.outsideX - curX, a.outsideZ - curZ) -
          Math.hypot(b.outsideX - curX, b.outsideZ - curZ)
      )[0];
      pushWp(nearestClosed.outsideX, nearestClosed.outsideZ);
      return waypoints.length > 0
        ? waypoints
        : [{ x: nearestClosed.outsideX, z: nearestClosed.outsideZ }];
    }

    if (openEntryPortals.length > 0) {
      const bestEntry = [...openEntryPortals].sort(
        (a, b) =>
          Math.hypot(a.outsideX - curX, a.outsideZ - curZ) +
          Math.hypot(targetX - a.insideX, targetZ - a.insideZ) -
          (Math.hypot(b.outsideX - curX, b.outsideZ - curZ) +
            Math.hypot(targetX - b.insideX, targetZ - b.insideZ))
      )[0];
      pushWp(bestEntry.outsideX, bestEntry.outsideZ);
      pushWp(bestEntry.insideX, bestEntry.insideZ);
      curX = bestEntry.insideX;
      curZ = bestEntry.insideZ;
      curZone = targetZone;
    }
  }

  // 6) Chặng cuối cùng trong cùng không gian tới đúng điểm click `(targetX, targetZ)`
  if (curZone && curZone === targetZone && startY < 2.2) {
    for (const dp of computeInteriorDetourPoints(
      curX,
      curZ,
      targetX,
      targetZ,
      curZone
    )) {
      pushWp(dp.x, dp.z);
    }
  }
  pushWp(targetX, targetZ);

  return waypoints.length > 0 ? waypoints : [{ x: targetX, z: targetZ }];
}
