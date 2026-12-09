import type { GrabbablePropKind } from "./city-grabbables";
import type { ZoneBounds } from "./layout";
import {
  VIETNAM_SEA_ARCHIPELAGOS,
  computeDistanceOutsideIsland,
} from "./ocean-diving";
import type { CityDistrictId } from "./types";

// ============================================================================
// 1. HỆ THỐNG ĐẶT TÊN ĐƯỜNG PHỐ & KHU VỰC DỄ NHẬN DIỆN (PLAIN VIETNAMESE)
// ============================================================================

export type CityDistrictCategory =
  | "food"
  | "study"
  | "sport_fun"
  | "sea_nature";

export const DISTRICT_CATEGORY_BY_ID: Record<
  CityDistrictId,
  CityDistrictCategory
> = {
  central_plaza: "study",
  academy: "study",
  expo_stage: "study",
  highrise_tower: "study",
  shopping_mall: "food",
  arcade_downtown: "sport_fun",
  carnival_park: "sport_fun",
  sports_complex: "sport_fun",
  soccer_stadium: "sport_fun",
  skate_kart_park: "sport_fun",
  food_street: "food",
  street_vendor_lane: "food",
  sakura_book_alley: "food",
  coastal_food_promenade: "food",
  central_park: "sea_nature",
  beach_pool: "sea_nature",
  marina_market: "sea_nature",
  observatory_hill: "sea_nature",
};

export interface NamedCityStreetDef {
  id: string;
  emoji: string;
  name: string;
  shortName: string;
  themeLabel: string;
  accentHex: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** 8 Tuyến đường & Con phố đặt tên tiếng Việt cực dễ nhớ trên bản đồ mở rộng 232m × 184m! */
export const CITY_NAMED_STREETS: NamedCityStreetDef[] = [
  {
    id: "pho-am-thuc",
    emoji: "🍜",
    name: "Phố Ẩm Thực Việt Nam",
    shortName: "Phố Ẩm Thực",
    themeLabel: "Gạch đất nung · Đèn lồng đỏ · Phở, Bánh mì, Bún chả",
    accentHex: "#EF4444",
    minX: 16.0,
    maxX: 90.0,
    minZ: 63.0,
    maxZ: 85.0,
  },
  {
    id: "pho-hang-rong",
    emoji: "🚲",
    name: "Phố Hàng Rong & Quà Vặt",
    shortName: "Phố Hàng Rong",
    themeLabel: "Gạch bông cổ điển · Gánh bắp nướng · Bánh tráng · Kem dạo",
    accentHex: "#F59E0B",
    minX: -108.0,
    maxX: -83.0,
    minZ: -64.0,
    maxZ: 64.0,
  },
  {
    id: "pho-den-long",
    emoji: "🏮",
    name: "Phố Đèn Lồng & Hoa Anh Đào",
    shortName: "Phố Đèn Lồng",
    themeLabel: "Đá xanh sỏi trắng · Hoa anh đào hồng · Bánh bao & Sách",
    accentHex: "#EC4899",
    minX: 83.0,
    maxX: 108.0,
    minZ: -64.0,
    maxZ: 64.0,
  },
  {
    id: "pho-xe-do-an",
    emoji: "🥐",
    name: "Phố Xe Đồ Ăn Bờ Bắc",
    shortName: "Phố Xe Đồ Ăn",
    themeLabel: "Sàn gỗ biển Pastel · Dãy xe Food-Truck & Đèn dây",
    accentHex: "#38BDF8",
    minX: -88.0,
    maxX: 88.0,
    minZ: -85.0,
    maxZ: -63.0,
  },
  {
    id: "duong-bai-tam",
    emoji: "🏖️",
    name: "Đường Bãi Tắm Cát Vàng",
    shortName: "Bãi Tắm Cát Vàng",
    themeLabel: "Lối bậc thang rộng 38m xuống thẳng mặt biển Vịnh Nam",
    accentHex: "#14B8A6",
    minX: -22.5,
    maxX: 16.0,
    minZ: 52.0,
    maxZ: 92.0,
  },
  {
    id: "dai-lo-trung-tam",
    emoji: "🛣️",
    name: "Đại Lộ Trung Tâm",
    shortName: "Đại Lộ Trung Tâm",
    themeLabel: "Trục đường chính Đông – Tây qua Đài Phun Nước",
    accentHex: "#0EA5E9",
    minX: -114.0,
    maxX: 114.0,
    minZ: -6.2,
    maxZ: 6.2,
  },
  {
    id: "duong-truong-hoc",
    emoji: "📚",
    name: "Đường Trường Học & Đu Quay",
    shortName: "Đường Trường Học",
    themeLabel: "Trục Bắc nối Quảng Trường ↔ Trường Học ↔ Khu Đu Quay",
    accentHex: "#2B8A9C",
    minX: -6.2,
    maxX: 6.2,
    minZ: -62.0,
    maxZ: -6.2,
  },
  {
    id: "dai-lo-dao-bien",
    emoji: "🌴",
    name: "Đại Lộ Dạo Biển 360°",
    shortName: "Đại Lộ Dạo Biển",
    themeLabel: "Đường dạo lát đá cẩm thạch kem & rặng dừa quanh bờ biển",
    accentHex: "#06B6D4",
    minX: -116.0,
    maxX: 116.0,
    minZ: 84.0,
    maxZ: 92.0,
  },
];

/** 8 Cột Biển Chỉ Đường Đa Hướng 3D đặt ngay các ngã tư dễ thấy từ xa! */
export const CITY_STREET_SIGNPOSTS: {
  id: string;
  x: number;
  z: number;
  mainTitle: string;
  directionsText: string;
  accentHex: string;
}[] = [
  {
    id: "sign-central-nw",
    x: -7.8,
    z: -7.6,
    mainTitle: "🪧 Ngã Tư Quảng Trường",
    directionsText: "⬅ Phố Hàng Rong · ⬆ Trường Học · ➡ Khu Trò Chơi",
    accentHex: "#0EA5E9",
  },
  {
    id: "sign-central-se",
    x: 8.2,
    z: 7.6,
    mainTitle: "🪧 Hướng Đi Biển & Ẩm Thực",
    directionsText: "⬇ Sân Bóng · ↘ Phố Ẩm Thực · 🏖️ Bãi Tắm",
    accentHex: "#F59E0B",
  },
  {
    id: "sign-food-street-west",
    x: 19.5,
    z: 68.5,
    mainTitle: "🍜 Cổng Phố Ẩm Thực Việt Nam",
    directionsText: "Phở Bò · Bánh Mì · Bún Chả · Nước Mía · Chè Huế",
    accentHex: "#EF4444",
  },
  {
    id: "sign-vendor-lane-center",
    x: -87.5,
    z: 6.8,
    mainTitle: "🚲 Đầu Phố Hàng Rong",
    directionsText: "⬆ Bắp Nướng & Bánh Tráng · ⬅ Bến Cảng Tây",
    accentHex: "#F59E0B",
  },
  {
    id: "sign-sakura-alley-center",
    x: 87.5,
    z: -6.8,
    mainTitle: "🏮 Đầu Phố Đèn Lồng & Hoa Đào",
    directionsText: "⬆ Bánh Bao & Sách · ⬇ Bến Tàu Đông",
    accentHex: "#EC4899",
  },
  {
    id: "sign-north-foodtruck",
    x: -10.5,
    z: -68.5,
    mainTitle: "🥐 Phố Xe Đồ Ăn Bờ Bắc",
    directionsText: "⬅ Xe Burger & Trà Đào · ⬆ Đài Ngắm Biển Bắc",
    accentHex: "#38BDF8",
  },
  {
    id: "sign-beach-entrance",
    x: -2.0,
    z: 52.5,
    mainTitle: "🏖️ Lối Xuống Bãi Tắm & Lặn Biển",
    directionsText: "⬇ Bơi Biển & Lặn Đáy Đại Dương [X]",
    accentHex: "#14B8A6",
  },
  {
    id: "sign-marina-pier",
    x: 60.0,
    z: 83.5,
    mainTitle: "⚓ Bến Du Thuyền & Tàu Ngầm",
    directionsText: "⬇ Ra Quần Đảo Hoàng Sa – Trường Sa",
    accentHex: "#06B6D4",
  },
];

// ============================================================================
// 2. THỰC ĐƠN 12 MÓN ĂN ĐƯỜNG PHỐ & QUÀ VẶT HÀNG RONG CẦM TRÊN TAY 3D
// ============================================================================

export interface StreetFoodDishDef {
  id: string;
  emoji: string;
  name: string;
  priceCoins: number; // 0 = Món mời miễn phí cho cả lớp!
  propKind: GrabbablePropKind;
  desc: string;
  tasteToast: string;
}

export const STREET_FOOD_MENU: StreetFoodDishDef[] = [
  {
    id: "banh_mi_sai_gon",
    emoji: "🥖",
    name: "Bánh Mì Sài Gòn Giòn Nóng",
    priceCoins: 0,
    propKind: "banh_mi",
    desc: "Ổ bánh mì đặc ruột nướng giòn rụm, nhân thịt nướng, đồ chua & ngò thơm!",
    tasteToast: "🥖 Đã nhận 1 Ổ Bánh Mì Sài Gòn giòn nóng cầm trên tay!",
  },
  {
    id: "bap_nuong_mo_hanh",
    emoji: "🌽",
    name: "Bắp Nướng Mỡ Hành Hàng Rong",
    priceCoins: 0,
    propKind: "grilled_corn",
    desc: "Bắp nếp nướng than hồng phết mỡ hành xanh mướt thơm nức cả góc phố!",
    tasteToast: "🌽 Cô hàng rong vừa quạt tặng bạn 1 trái Bắp Nướng Mỡ Hành thơm phức!",
  },
  {
    id: "kem_dua_chuong",
    emoji: "🍦",
    name: "Kem Ốc Quế Dừa Chuông Leng Keng",
    priceCoins: 0,
    propKind: "ice_cream",
    desc: "Kem dừa mát lạnh rắc đậu phộng rang giòn từ xe kem dạo tuổi thơ!",
    tasteToast: "🔔 Leng keng! Bạn vừa nhận 1 cây Kem Ốc Quế mát lạnh cầm tay!",
  },
  {
    id: "nuoc_mia_tac",
    emoji: "🥤",
    name: "Nước Mía Tắc Siêu Sạch Đá Tuyết",
    priceCoins: 5,
    propKind: "sugarcane_cup",
    desc: "Nước mía ép tươi thơm mùi tắc xanh giải nhiệt tức thì sau giờ học code!",
    tasteToast: "🥤 Một ly Nước Mía Tắc mát rượi đã nằm gọn trên tay bạn!",
  },
  {
    id: "pho_bo_ha_noi",
    emoji: "🍜",
    name: "Phở Bò Gia Truyền Nóng Hổi",
    priceCoins: 10,
    propKind: "pho_bowl",
    desc: "Tô phở nước dùng ninh xương trong ngọt, bánh phở mềm và hành lá thơm lừng!",
    tasteToast: "🍜 Đang bưng Tô Phở Bò Gia Truyền nghi ngút khói — tìm bàn ngồi thưởng thức nhé!",
  },
  {
    id: "thit_xien_nuong",
    emoji: "🍢",
    name: "Thịt Xiên Nướng & Cá Viên Chiên",
    priceCoins: 8,
    propKind: "skewer_bbq",
    desc: "Xiên que vàng ươm chấm tương ớt ngọt cay đúng chuẩn quà vặt cổng trường!",
    tasteToast: "🍢 Đã cầm 1 xiên Thịt Nướng & Cá Viên Chiên nóng hổi trên tay!",
  },
  {
    id: "banh_trang_tron",
    emoji: "🥗",
    name: "Bánh Tráng Trộn & Xoài Lắc Muối Tôm",
    priceCoins: 6,
    propKind: "skewer_bbq",
    desc: "Món quà vặt quốc dân chua cay mặn ngọt với xoài xanh, trứng cút & rau răm!",
    tasteToast: "🥗 Đã mua phần Quà vặt Bánh Tráng Trộn & Xoài Lắc siêu cuốn!",
  },
  {
    id: "tra_sua_tran_chau",
    emoji: "🧋",
    name: "Trà Sữa Trân Châu Đường Đen",
    priceCoins: 8,
    propKind: "boba_cup",
    desc: "Trân châu dẻo mềm quyện sữa tươi béo ngậy tiếp năng lượng giải thuật toán!",
    tasteToast: "🧋 Đã cầm ly Trà Sữa Trân Châu Đường Đen cực ngon!",
  },
  {
    id: "dua_tuoi_bien",
    emoji: "🥥",
    name: "Trái Dừa Xiêm Bờ Biển Mát Lạnh",
    priceCoins: 6,
    propKind: "coconut_drink",
    desc: "Dừa xiêm chặt tại chỗ ngọt thanh mát rượi bên tiếng sóng biển!",
    tasteToast: "🥥 Đã cầm 1 Trái Dừa Xiêm tươi mát lạnh dạo biển!",
  },
  {
    id: "ca_phe_sua_da",
    emoji: "☕",
    name: "Cacao Sữa Đá / Matcha Kem Cheese",
    priceCoins: 6,
    propKind: "coffee_cup",
    desc: "Thức uống thơm béo giúp tỉnh táo sáng tạo ý tưởng sản phẩm mới!",
    tasteToast: "☕ Đã cầm ly Cacao / Matcha thơm lừng trên tay!",
  },
  {
    id: "burger_pho_mai",
    emoji: "🍔",
    name: "Burger Phô Mai & Khoai Tây Lắc",
    priceCoins: 12,
    propKind: "burger_box",
    desc: "Burger bò nướng phô mai tan chảy từ xe Food-Truck Pastel bờ Bắc!",
    tasteToast: "🍔 Đã nhận 1 chiếc Burger Phô Mai nóng sốt từ Xe Food-Truck!",
  },
  {
    id: "banh_bao_takoyaki",
    emoji: "🥟",
    name: "Bánh Bao Nóng & Bánh Bạch Tuộc Takoyaki",
    priceCoins: 10,
    propKind: "burger_box",
    desc: "Món nóng hổi từ xửng hấp tre tại Phố Đèn Lồng Hoa Anh Đào!",
    tasteToast: "🥟 Đã nhận phần Bánh Bao Nóng & Takoyaki thơm lừng!",
  },
];

export const STREET_FOOD_BY_ID: Record<string, StreetFoodDishDef> =
  Object.fromEntries(STREET_FOOD_MENU.map((d) => [d.id, d]));

// ============================================================================
// 3. 13 QUẦY ĐỒ ĂN CỐ ĐỊNH & 3 XE HÀNG RONG DI ĐỘNG KHẮP PHỐ PHƯỜNG
// ============================================================================

export type FoodStallVisualStyle =
  | "viet_stall"
  | "bamboo_pole"
  | "push_cart"
  | "food_truck"
  | "lantern_shop";

export interface CityFoodStallDef {
  id: string;
  emoji: string;
  name: string;
  streetLabel: string;
  cryText: string;
  style: FoodStallVisualStyle;
  x: number;
  z: number;
  yaw: number;
  accentHex: string;
  featuredDishId: string;
  dishIds: string[];
}

export const CITY_FOOD_STALLS: CityFoodStallDef[] = [
  // --- CON PHỐ 1: 🍜 PHỐ ẨM THỰC VIỆT NAM (Nam-Đông, z = 75..78) ---
  {
    id: "stall-pho-bo",
    emoji: "🍜",
    name: "Quán Phở Bò Gia Truyền Hà Nội",
    streetLabel: "Phố Ẩm Thực Việt Nam",
    cryText: "Nồi nước dùng thơm quế hồi nghi ngút khói!",
    style: "viet_stall",
    x: 26.0,
    z: 77.5,
    yaw: Math.PI,
    accentHex: "#EF4444",
    featuredDishId: "pho_bo_ha_noi",
    dishIds: ["pho_bo_ha_noi", "banh_mi_sai_gon", "nuoc_mia_tac"],
  },
  {
    id: "stall-banh-mi",
    emoji: "🥖",
    name: "Tiệm Bánh Mì Giòn Nóng Sài Gòn",
    streetLabel: "Phố Ẩm Thực Việt Nam",
    cryText: "Bánh mì đặc ruột giòn rụm miễn phí cho cả lớp!",
    style: "push_cart",
    x: 35.5,
    z: 77.5,
    yaw: Math.PI,
    accentHex: "#F59E0B",
    featuredDishId: "banh_mi_sai_gon",
    dishIds: ["banh_mi_sai_gon", "ca_phe_sua_da", "nuoc_mia_tac"],
  },
  {
    id: "stall-bun-cha",
    emoji: "🍢",
    name: "Hàng Bún Chả & Thịt Xiên Nướng Than Hồng",
    streetLabel: "Phố Ẩm Thực Việt Nam",
    cryText: "Thịt xiên nướng thơm nức cả con phố đèn lồng!",
    style: "viet_stall",
    x: 45.0,
    z: 77.5,
    yaw: Math.PI,
    accentHex: "#EA580C",
    featuredDishId: "thit_xien_nuong",
    dishIds: ["thit_xien_nuong", "pho_bo_ha_noi", "nuoc_mia_tac"],
  },
  {
    id: "stall-nuoc-mia",
    emoji: "🥤",
    name: "Xe Nước Mía Tắc & Dừa Tươi Mát Lạnh",
    streetLabel: "Phố Ẩm Thực Việt Nam",
    cryText: "Nước mía ép tươi 100% mát lạnh giải khát!",
    style: "push_cart",
    x: 54.5,
    z: 77.5,
    yaw: Math.PI,
    accentHex: "#84CC16",
    featuredDishId: "nuoc_mia_tac",
    dishIds: ["nuoc_mia_tac", "dua_tuoi_bien", "tra_sua_tran_chau"],
  },
  {
    id: "stall-che-hue",
    emoji: "🍧",
    name: "Gánh Chè Huế & Kem Dừa Bờ Biển",
    streetLabel: "Phố Ẩm Thực Việt Nam",
    cryText: "Chè đậu đỏ, khúc bạch & kem dừa ngọt mát!",
    style: "bamboo_pole",
    x: 75.5,
    z: 77.5,
    yaw: Math.PI,
    accentHex: "#EC4899",
    featuredDishId: "kem_dua_chuong",
    dishIds: ["kem_dua_chuong", "tra_sua_tran_chau", "dua_tuoi_bien"],
  },

  // --- CON PHỐ 2: 🚲 PHỐ HÀNG RONG & QUÀ VẶT (Cánh Tây, x = -98..-93) ---
  {
    id: "stall-bap-nuong",
    emoji: "🌽",
    name: "Gánh Hàng Rong Bắp Nướng Mỡ Hành",
    streetLabel: "Phố Hàng Rong",
    cryText: "Đôi quang gánh tre & bếp than quạt bắp nếp thơm lừng!",
    style: "bamboo_pole",
    x: -98.5,
    z: -24.0,
    yaw: Math.PI / 2,
    accentHex: "#FACC15",
    featuredDishId: "bap_nuong_mo_hanh",
    dishIds: ["bap_nuong_mo_hanh", "banh_mi_sai_gon", "nuoc_mia_tac"],
  },
  {
    id: "stall-banh-trang",
    emoji: "🥗",
    name: "Xe Đẩy Bánh Tráng Trộn & Xoài Lắc",
    streetLabel: "Phố Hàng Rong",
    cryText: "Quà vặt cổng trường chua cay hấp dẫn!",
    style: "push_cart",
    x: -98.5,
    z: -10.0,
    yaw: Math.PI / 2,
    accentHex: "#F97316",
    featuredDishId: "banh_trang_tron",
    dishIds: ["banh_trang_tron", "thit_xien_nuong", "tra_sua_tran_chau"],
  },
  {
    id: "stall-ca-vien",
    emoji: "🍡",
    name: "Xe Cá Viên Chiên & Xúc Xích Phô Mai",
    streetLabel: "Phố Hàng Rong",
    cryText: "Chảo chiên vàng giòn rộp rộp bên ô dù cầu vồng!",
    style: "push_cart",
    x: -98.5,
    z: 16.0,
    yaw: Math.PI / 2,
    accentHex: "#FB7185",
    featuredDishId: "thit_xien_nuong",
    dishIds: ["thit_xien_nuong", "banh_trang_tron", "nuoc_mia_tac"],
  },
  {
    id: "stall-kem-dao-tay",
    emoji: "🍦",
    name: "Xe Kem Dừa Ốc Quế Chuông Đồng",
    streetLabel: "Phố Hàng Rong",
    cryText: "Leng keng kem dừa mát lạnh miễn phí đây!",
    style: "push_cart",
    x: -98.5,
    z: 31.0,
    yaw: Math.PI / 2,
    accentHex: "#38BDF8",
    featuredDishId: "kem_dua_chuong",
    dishIds: ["kem_dua_chuong", "dua_tuoi_bien", "bap_nuong_mo_hanh"],
  },

  // --- CON PHỐ 3: 🏮 PHỐ ĐÈN LỒNG & HOA ANH ĐÀO (Cánh Đông, x = +98) ---
  {
    id: "stall-banh-bao",
    emoji: "🥟",
    name: "Tiệm Bánh Bao Xửng Tre & Đèn Lồng Đỏ",
    streetLabel: "Phố Đèn Lồng & Hoa Đào",
    cryText: "Xửng bánh bao nóng hổi dưới tán hoa anh đào!",
    style: "lantern_shop",
    x: 98.5,
    z: -24.0,
    yaw: -Math.PI / 2,
    accentHex: "#F43F5E",
    featuredDishId: "banh_bao_takoyaki",
    dishIds: ["banh_bao_takoyaki", "tra_sua_tran_chau", "ca_phe_sua_da"],
  },
  {
    id: "stall-takoyaki-east",
    emoji: "🐙",
    name: "Quầy Bánh Bạch Tuộc Takoyaki & Matcha",
    streetLabel: "Phố Đèn Lồng & Hoa Đào",
    cryText: "Takoyaki nóng giòn & Matcha kem sữa thơm mát!",
    style: "lantern_shop",
    x: 98.5,
    z: 10.0,
    yaw: -Math.PI / 2,
    accentHex: "#EC4899",
    featuredDishId: "ca_phe_sua_da",
    dishIds: ["banh_bao_takoyaki", "ca_phe_sua_da", "kem_dua_chuong"],
  },

  // --- CON PHỐ 4: 🥐 PHỐ XE ĐỒ ĂN LƯU ĐỘNG BỜ BẮC (Cánh Bắc, z = -77.5) ---
  {
    id: "truck-burger-north",
    emoji: "🍔",
    name: "Xe Food-Truck Burger Phô Mai Vàng Bơ",
    streetLabel: "Phố Xe Đồ Ăn Bờ Bắc",
    cryText: "Xe Van cổ điển phục vụ Burger nóng & Khoai tây lắc!",
    style: "food_truck",
    x: -48.0,
    z: -77.5,
    yaw: 0,
    accentHex: "#FACC15",
    featuredDishId: "burger_pho_mai",
    dishIds: ["burger_pho_mai", "tra_sua_tran_chau", "kem_dua_chuong"],
  },
  {
    id: "truck-crepe-north",
    emoji: "🍓",
    name: "Xe Food-Truck Bánh Crepe & Trà Đào Hồng Pastel",
    streetLabel: "Phố Xe Đồ Ăn Bờ Bắc",
    cryText: "Thưởng thức Trà Đào & Bánh ngọt ngắm vịnh biển Bắc!",
    style: "food_truck",
    x: 42.0,
    z: -77.5,
    yaw: 0,
    accentHex: "#FB7185",
    featuredDishId: "tra_sua_tran_chau",
    dishIds: ["tra_sua_tran_chau", "ca_phe_sua_da", "kem_dua_chuong"],
  },
];

export const CITY_FOOD_STALL_BY_ID: Record<string, CityFoodStallDef> =
  Object.fromEntries(CITY_FOOD_STALLS.map((s) => [s.id, s]));

// ============================================================================
// 4. BA XE HÀNG RONG DI ĐỘNG RAO QUÀ VẶT DỌC ĐẠI LỘ THÀNH PHỐ (60 FPS)
// ============================================================================

export interface RoamingStreetVendorDef {
  id: string;
  emoji: string;
  name: string;
  cryBanner: string;
  vehicleKind: "bicycle_hawker" | "icecream_cart" | "snack_pushcart";
  ax: number;
  az: number;
  bx: number;
  bz: number;
  speed: number;
  accentHex: string;
  featuredDishId: string;
  dishIds: string[];
}

export const ROAMING_STREET_VENDORS: RoamingStreetVendorDef[] = [
  {
    id: "roam-banhmi-bike",
    emoji: "🚲",
    name: "Xe Đạp Hàng Rong Bánh Mì Sài Gòn",
    cryBanner: "🥖 Bánh mì Sài Gòn nóng giòn đặc ruột đây!",
    vehicleKind: "bicycle_hawker",
    ax: -82.0,
    az: 6.4,
    bx: 82.0,
    bz: 6.4,
    speed: 2.35,
    accentHex: "#F59E0B",
    featuredDishId: "banh_mi_sai_gon",
    dishIds: ["banh_mi_sai_gon", "bap_nuong_mo_hanh", "nuoc_mia_tac"],
  },
  {
    id: "roam-icecream-bell",
    emoji: "🍦",
    name: "Xe Kem Dạo Chuông Leng Keng",
    cryBanner: "🔔 Leng keng! Kem ốc quế dừa mát lạnh miễn phí đây!",
    vehicleKind: "icecream_cart",
    ax: -15.8,
    az: 10.0,
    bx: -15.8,
    bz: 66.0,
    speed: 1.85,
    accentHex: "#38BDF8",
    featuredDishId: "kem_dua_chuong",
    dishIds: ["kem_dua_chuong", "dua_tuoi_bien", "tra_sua_tran_chau"],
  },
  {
    id: "roam-snack-cart",
    emoji: "🍡",
    name: "Xe Đẩy Cá Viên Chiên & Bắp Nướng Dạo",
    cryBanner: "🍢 Cá viên chiên, bắp nướng mỡ hành nóng hổi đê!",
    vehicleKind: "snack_pushcart",
    ax: -88.0,
    az: 69.5,
    bx: 18.0,
    bz: 69.5,
    speed: 2.05,
    accentHex: "#FB7185",
    featuredDishId: "thit_xien_nuong",
    dishIds: ["thit_xien_nuong", "bap_nuong_mo_hanh", "banh_trang_tron"],
  },
];

/** Tính tọa độ & hướng quay mượt mà theo thời gian thực của từng Xe Hàng Rong Di Động. */
export function computeRoamingVendorTransformAtTime(
  vendor: RoamingStreetVendorDef,
  elapsedSec: number
): { x: number; z: number; yaw: number } {
  const dx = vendor.bx - vendor.ax;
  const dz = vendor.bz - vendor.az;
  const segLen = Math.hypot(dx, dz) || 1;
  const cycleDist = segLen * 2;
  const traveled = ((elapsedSec * vendor.speed) % cycleDist + cycleDist) % cycleDist;
  const forward = traveled <= segLen;
  const t = forward ? traveled / segLen : 2 - traveled / segLen;
  const x = vendor.ax + dx * t;
  const z = vendor.az + dz * t;
  const yaw = forward ? Math.atan2(dx, dz) : Math.atan2(-dx, -dz);
  return { x, z, yaw };
}

/** Nhận diện tức thì tên con phố / khu vực / quần đảo người chơi đang đứng bằng tiếng Việt dễ hiểu 100%! */
export function detectCurrentNamedStreetOrArea(
  x: number,
  z: number,
  islandBounds: ZoneBounds,
  y: number = 0
): { emoji: string; label: string } {
  // 1) Kiểm tra nếu đang ở trên 6 Quần đảo & Hải đảo Việt Nam
  for (const arch of VIETNAM_SEA_ARCHIPELAGOS) {
    if (Math.hypot(x - arch.x, z - arch.z) <= arch.shoalRadius + 4.0) {
      return { emoji: arch.emoji, label: arch.shortName };
    }
  }

  // 2) Nếu đã ra ngoài khơi biển lớn
  const distOut = computeDistanceOutsideIsland(x, z, islandBounds);
  if (distOut > 7.2) {
    return { emoji: "🌊", label: "Đại Dương Biển Đông" };
  }
  if (distOut > 0.4) {
    return { emoji: "🏖️", label: "Bờ Cát Vàng Ven Biển" };
  }

  // 2b) Nhận diện trực tiếp Tầng 1/2/3 bên trong Trung Tâm Thương Mại, Tòa Cao Tầng & Cửa Hàng 24/7!
  if (x >= 45.0 && x <= 85.0 && z >= -66.0 && z <= -42.0) {
    return y >= 2.25
      ? { emoji: "🍿", label: "TTTM CodeLuma Plaza · Tầng 2" }
      : { emoji: "🏬", label: "TTTM CodeLuma Plaza · Tầng 1" };
  }
  if (x >= -85.0 && x <= -57.0 && z >= -66.0 && z <= -42.0) {
    if (y >= 6.6) {
      return { emoji: "🌇", label: "Tòa Tháp SkyTower · Sân Thượng 3F" };
    }
    if (y >= 2.25) {
      return { emoji: "💻", label: "Tòa Tháp SkyTower · Văn Phòng 2F" };
    }
    return { emoji: "🏙️", label: "Tòa Tháp SkyTower · Đại Sảnh 1F" };
  }
  if (x >= -31.5 && x <= -8.8 && z >= 65.0 && z <= 75.0) {
    return x <= -20.0
      ? { emoji: "🏪", label: "Cửa Hàng Tiện Lợi 24/7 LumaMart" }
      : { emoji: "🥐", label: "Tiệm Bánh Pháp Maison Bakery" };
  }

  // 3) Kiểm tra 8 tuyến đường / con phố có tên rõ ràng
  for (const st of CITY_NAMED_STREETS) {
    if (x >= st.minX && x <= st.maxX && z >= st.minZ && z <= st.maxZ) {
      return { emoji: st.emoji, label: st.name };
    }
  }

  // 4) Phân khu nội đô gần gũi
  if (x < -10 && z < -8) return { emoji: "🏫", label: "Trường Học CodeLuma" };
  if (x > 10 && x < 35 && z < -8)
    return { emoji: "🕹️", label: "Khu Trò Chơi & Trà Sữa" };
  if (x >= 35 && z < -8) return { emoji: "🚀", label: "Khu Triển Lãm Sản Phẩm" };
  if (Math.abs(x) <= 16 && z > 8 && z < 40)
    return { emoji: "⚽", label: "Sân Bóng Đá" };
  if (x < -16 && x > -52 && z > 8 && z < 44)
    return { emoji: "🌳", label: "Công Viên Hồ Cá Koi" };
  if (x > 18 && x < 52 && z > 8 && z < 42)
    return { emoji: "🏊", label: "Hồ Bơi Bờ Biển" };
  if (x <= -52 && z < 32)
    return { emoji: "🏀", label: "Sân Bóng Rổ & Cầu Lông" };
  if (x <= -32 && z >= 42)
    return { emoji: "🔭", label: "Đồi Thiên Văn & Lửa Trại" };
  if (Math.abs(x) <= 36 && z <= -42)
    return { emoji: "🎡", label: "Khu Vui Chơi Đu Quay" };
  if (x >= 52 && z < 22)
    return { emoji: "🏎️", label: "Trường Đua Xe & Trượt Ván" };
  if (x >= 52 && z >= 22)
    return { emoji: "⚓", label: "Bến Du Thuyền & Bóng Chuyền" };

  return { emoji: "⛲", label: "Quảng Trường Trung Tâm" };
}
