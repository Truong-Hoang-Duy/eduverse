"use client";

import { Compass, MapPin, Navigation, Sparkles, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import {
  CITY_BUS_STOPS,
  CITY_KNOWLEDGE_CRYSTALS,
  CITY_NPC_PEDESTRIANS,
  type CityShuttleState,
} from "@/lib/classroom3d/city-life";
import {
  DISTRICT_CATEGORY_BY_ID,
  type CityDistrictCategory,
} from "@/lib/classroom3d/city-street-food";
import { CITY_DISTRICTS, ZONE_BOUNDS } from "@/lib/classroom3d/layout";
import {
  VIETNAM_SEA_ARCHIPELAGOS,
  type VietnamArchipelagoId,
} from "@/lib/classroom3d/ocean-diving";
import type { CityDistrictId, PlayerState } from "@/lib/classroom3d/types";

export interface CityExpandedMapDialogProps {
  open: boolean;
  selfUserId: string;
  activeDistrict: CityDistrictId;
  onlinePlayers: PlayerState[];
  shuttles: CityShuttleState[];
  liveNpcs: { id: string; x: number; z: number }[];
  collectedCrystals: string[];
  visitedArchipelagoIds?: string[];
  onClose: () => void;
  onTeleportDistrict: (districtId: CityDistrictId) => void;
  onSailToArchipelago?: (archId: VietnamArchipelagoId) => void;
  onWalkToWorldPoint: (x: number, z: number) => void;
  onFocusPlayer: (userId: string) => void;
}

function toMapPct(x: number, z: number): { left: string; top: string } {
  const cb = ZONE_BOUNDS.city;
  const nx = Math.max(2, Math.min(98, ((x - cb.minX) / (cb.maxX - cb.minX)) * 100));
  const nz = Math.max(3, Math.min(97, ((z - cb.minZ) / (cb.maxZ - cb.minZ)) * 100));
  return { left: `${nx}%`, top: `${nz}%` };
}

/**
 * 🗺️ BẢN ĐỒ THÀNH PHỐ MỞ RỘNG TOÀN CẢNH (Click từ Mini-Map góc trái hoặc nhấn phím [M]):
 * - Hiển thị trực tiếp vị trí Bản thân, Bạn cùng lớp, 2 Xe Điện Tự Hành, 10 Người đi bộ NPC, 3 Trạm Xe Buýt & Tinh thể Tri thức.
 * - Click vào Khu phố để Dịch chuyển nhanh 1 chạm, hoặc Click BẤT KỲ ĐIỂM NÀO trên mặt bản đồ để nhân vật tự chạy/lái xe tới!
 */
export function CityExpandedMapDialog({
  open,
  selfUserId,
  activeDistrict,
  onlinePlayers,
  shuttles,
  liveNpcs,
  collectedCrystals,
  visitedArchipelagoIds = [],
  onClose,
  onTeleportDistrict,
  onSailToArchipelago,
  onWalkToWorldPoint,
  onFocusPlayer,
}: CityExpandedMapDialogProps) {
  const [mounted, setMounted] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<
    "all" | CityDistrictCategory
  >("all");

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !open) return null;

  const cb = ZONE_BOUNDS.city;

  const handleMapCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const rz = (e.clientY - rect.top) / rect.height;
    const worldX = cb.minX + rx * (cb.maxX - cb.minX);
    const worldZ = cb.minZ + rz * (cb.maxZ - cb.minZ);
    onWalkToWorldPoint(
      Number(worldX.toFixed(1)),
      Number(worldZ.toFixed(1))
    );
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9998] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md select-none"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-cyan-400/35 bg-slate-900/95 p-5 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bản đồ lớn */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300 ring-1 ring-teal-400/40">
              <Compass className="size-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-white sm:text-lg">
                Bản Đồ Thành Phố CodeLuma Mở Rộng (18 Khu Vực · 232m × 184m)
              </h2>
              <p className="text-xs text-slate-300">
                Chọn nhóm khu vực bên dưới hoặc bấm trực tiếp vào{" "}
                <strong>18 biển tên</strong> để đến ngay (Trung Tâm Thương Mại, Tòa Cao Tầng, Phố Ẩm Thực, Trường Học, Biển Đảo...)!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 bg-slate-800/90 p-2 text-slate-300 transition hover:bg-slate-700 hover:text-white"
            aria-label="Đóng bản đồ lớn"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Bộ lọc nhóm Khu phố cực dễ tìm cho Học viên & Giáo viên */}
        <div className="mb-2.5 flex flex-wrap items-center gap-1.5 text-xs">
          {[
            { id: "all" as const, label: "🗺️ Tất cả (18)" },
            { id: "food" as const, label: "🏬 TTTM · Đồ ăn & Hàng rong (5)" },
            { id: "study" as const, label: "🏫 Trường học · Cao ốc & Triển lãm (4)" },
            { id: "sport_fun" as const, label: "⚽ Thể thao & Trò chơi (5)" },
            { id: "sea_nature" as const, label: "🌊 Công viên & Bến biển (4)" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`rounded-full border px-3 py-1 font-bold transition ${
                categoryFilter === tab.id
                  ? "border-cyan-300 bg-cyan-500 text-slate-950 shadow"
                  : "border-white/15 bg-white/8 text-slate-200 hover:bg-white/15"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Khung Bản đồ Kiến trúc Tương tác tỉ lệ thực 232:184 kèm 4 Tuyến Phố Mới & Bờ Biển Cát Vàng */}
        <div
          onClick={handleMapCanvasClick}
          title="Click vào vị trí bất kỳ để tự động di chuyển tới đó"
          className="relative aspect-[116/82] w-full cursor-crosshair overflow-hidden rounded-2xl border border-cyan-400/35 bg-gradient-to-br from-sky-900 via-cyan-800/90 to-blue-950 shadow-inner"
        >
          {/* Vòng Sóng Ngọc Lam & Bãi Cát Vàng Coral Sand bo tròn ôm trọn Đảo */}
          <div className="pointer-events-none absolute inset-1.5 rounded-[22px] border-2 border-cyan-200/35 bg-cyan-400/15 shadow-[0_0_24px_rgba(45,212,191,0.22)]" />
          <div className="pointer-events-none absolute inset-3 rounded-[18px] border-[5px] border-amber-200/65 bg-emerald-900/75 shadow-inner" />

          {/* Vịnh Bãi Tắm Cát Vàng Bờ Nam + 3 Cầu Cảng Bến Thuyền + Hải Đăng & Chòi Hoàng Hôn */}
          <div
            style={{ left: "48.8%", top: "91.5%", width: "22%", height: "11%" }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-t-2xl border border-amber-200/60 bg-amber-300/30"
          >
            <span className="absolute inset-x-0 top-1 text-center text-[9px] font-bold text-amber-100/90">
              🏖️ Vịnh Bãi Tắm
            </span>
          </div>
          {/* Bến Sunset Marina (Nam), Bến Cảng Tây & Bến Vịnh Đông */}
          <div
            style={{ left: "87.2%", top: "95.5%", width: "5.5%", height: "8.5%" }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-sm border border-amber-300/70 bg-amber-700/85"
          />
          <div
            style={{ left: "2.2%", top: "50%", width: "4.5%", height: "5.5%" }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-sm border border-amber-300/70 bg-amber-700/85"
          />
          <div
            style={{ left: "97.8%", top: "67.6%", width: "4.5%", height: "5.2%" }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-sm border border-amber-300/70 bg-amber-700/85"
          />
          <span
            style={{ left: "94.5%", top: "7.5%" }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-xs"
            title="Hải Đăng Mũi Đông-Bắc"
          >
            🗼
          </span>
          <span
            style={{ left: "94.2%", top: "92.5%" }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-xs"
            title="Chòi Vọng Cảnh Hoàng Hôn"
          >
            🌅
          </span>

          {/* Đại lộ Đông-Tây & Bắc-Nam + Vòng xoay Đài Phun Nước (0,0) */}
          <div className="pointer-events-none absolute inset-x-2 top-1/2 h-[10.5%] -translate-y-1/2 border-y border-amber-200/25 bg-slate-800/95">
            <div className="absolute inset-x-4 top-1/2 border-t border-dashed border-amber-300/60" />
          </div>
          <div className="pointer-events-none absolute top-2 bottom-1/2 left-1/2 w-[8.5%] -translate-x-1/2 border-x border-amber-200/25 bg-slate-800/95">
            <div className="absolute inset-y-3 left-1/2 border-l border-dashed border-amber-300/60" />
          </div>
          <div className="pointer-events-none absolute top-1/2 left-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-cyan-300/60 bg-slate-800 shadow-lg">
            <span className="text-sm">⛲</span>
          </div>

          {/* 11 Khối Kiến Trúc Khu Phố & Trung Tâm Thể Thao - Giải Trí Mở Rộng */}
          {/* Khu Bắc Ngoài: Công Viên Vui Chơi Carnival + Tòa Cao Tầng SkyTower (Tây-Bắc) + Trung Tâm Thương Mại (Đông-Bắc) */}
          <div
            style={{ left: "13%", top: "14%", width: "13%", height: "14%" }}
            className="pointer-events-none absolute rounded-xl border border-sky-300/60 bg-sky-500/25"
          />
          <div
            style={{ left: "29%", top: "3.5%", width: "42%", height: "13%" }}
            className="pointer-events-none absolute rounded-xl border border-pink-400/50 bg-pink-500/20"
          />
          <div
            style={{ left: "70%", top: "14%", width: "17%", height: "14%" }}
            className="pointer-events-none absolute rounded-xl border border-rose-300/60 bg-rose-500/25"
          />
          {/* Khu Tây Ngoài: Liên Hợp Thể Thao (Bóng Rổ 3x3 + Cầu Lông & Pickleball) */}
          <div
            style={{ left: "3%", top: "24%", width: "13%", height: "50%" }}
            className="pointer-events-none absolute rounded-xl border border-orange-400/50 bg-orange-500/20"
          />
          {/* Khu Đông Ngoài: Đường Đua Go-Kart & Skatepark */}
          <div
            style={{ left: "84%", top: "23%", width: "13%", height: "42%" }}
            className="pointer-events-none absolute rounded-xl border border-yellow-400/50 bg-yellow-500/18"
          />
          {/* 1. Tòa Học Viện + Thư Viện + Lab AI */}
          <div
            style={{ left: "21%", top: "22%", width: "23%", height: "22%" }}
            className="pointer-events-none absolute rounded-xl border border-teal-300/45 bg-teal-500/18"
          />
          {/* 2. Cyber Arcade & Cafe Góc Phố */}
          <div
            style={{ left: "56%", top: "22%", width: "14%", height: "22%" }}
            className="pointer-events-none absolute rounded-xl border border-fuchsia-400/45 bg-fuchsia-500/15"
          />
          {/* 3. Sảnh Triển Lãm & Sân khấu Demo Day */}
          <div
            style={{ left: "71%", top: "22%", width: "10%", height: "22%" }}
            className="pointer-events-none absolute rounded-xl border border-amber-400/45 bg-amber-500/15"
          />
          {/* 4. Công Viên Thành Phố & Hồ Cá Koi */}
          <div
            style={{ left: "21%", top: "56%", width: "20%", height: "22%" }}
            className="pointer-events-none absolute rounded-xl border border-emerald-400/40 bg-emerald-500/18"
          />
          {/* 5. Sân Vận Động Bóng Đá 3-5-7 Người */}
          <div
            style={{ left: "42%", top: "61%", width: "16%", height: "16%" }}
            className="pointer-events-none absolute rounded-xl border-2 border-white/45 bg-green-600/35"
          />
          {/* 6. Hồ Bơi Resort Bờ Biển */}
          <div
            style={{ left: "62%", top: "58%", width: "17%", height: "20%" }}
            className="pointer-events-none absolute rounded-xl border border-sky-300/50 bg-sky-500/22"
          />
          {/* Khu Đông-Nam Ngoài: Bóng Chuyền Bãi Biển & Phố Đêm Ẩm Thực */}
          <div
            style={{ left: "64%", top: "73%", width: "31%", height: "21%" }}
            className="pointer-events-none absolute rounded-xl border border-amber-300/45 bg-amber-500/18"
          />
          {/* Khu Tây-Nam Ngoài: Đài Thiên Văn & Đồi Lửa Trại */}
          <div
            style={{ left: "8%", top: "82%", width: "36%", height: "13%" }}
            className="pointer-events-none absolute rounded-xl border border-indigo-400/50 bg-indigo-500/22"
          />

          {/* 3 Trạm Xe Buýt Thông Minh */}
          {CITY_BUS_STOPS.map((stop) => {
            const pos = toMapPct(stop.x, stop.z);
            return (
              <div
                key={stop.id}
                style={pos}
                title={stop.name}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-sky-300/60 bg-slate-900/90 px-1.5 py-0.5 text-[10px] shadow"
              >
                🚏
              </div>
            );
          })}

          {/* Tinh Thể Tri Thức chưa thu thập */}
          {CITY_KNOWLEDGE_CRYSTALS.map((c) => {
            if (collectedCrystals.includes(c.id)) return null;
            const pos = toMapPct(c.x, c.z);
            return (
              <div
                key={c.id}
                style={pos}
                title={`${c.title} (+15 Xu)`}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 animate-pulse text-xs drop-shadow"
              >
                💎
              </div>
            );
          })}

          {/* 10 Người đi bộ NPC di chuyển trực tiếp */}
          {CITY_NPC_PEDESTRIANS.map((npc) => {
            const live = liveNpcs.find((n) => n.id === npc.id);
            const x = live?.x ?? npc.waypoints[0].x;
            const z = live?.z ?? npc.waypoints[0].z;
            const pos = toMapPct(x, z);
            const hasQuiz = Boolean(npc.quizzes && npc.quizzes.length > 0);
            return (
              <div
                key={npc.id}
                style={pos}
                title={`${npc.name} (${npc.roleBadge})`}
                className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-1 text-[10px] leading-tight shadow ${
                  hasQuiz
                    ? "border border-amber-300/70 bg-amber-500/30 text-amber-100"
                    : "bg-slate-900/70 text-slate-200"
                }`}
              >
                {hasQuiz ? "💬" : "·"}
              </div>
            );
          })}

          {/* 2 Xe Điện Tự Hành di chuyển trực tiếp trên đại lộ */}
          {shuttles.map((s) => {
            const pos = toMapPct(s.x, s.z);
            return (
              <div
                key={s.id}
                style={pos}
                title={s.name}
                className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-md border border-emerald-300/70 bg-slate-950/90 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200 shadow"
              >
                🚌
              </div>
            );
          })}

          {/* 4 Dải Tuyến Phố Mới Đa Dạng Vòng Ngoài (Phố Ẩm Thực · Phố Hàng Rong · Phố Đèn Lồng · Phố Xe Đồ Ăn Bắc) */}
          <div
            style={{ left: "58%", top: "86.5%", width: "31%", height: "8%" }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-lg border border-red-400/60 bg-red-600/28"
          />
          <div
            style={{ left: "8.5%", top: "50%", width: "7.5%", height: "68%" }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-lg border border-amber-400/60 bg-amber-500/24"
          />
          <div
            style={{ left: "91.5%", top: "50%", width: "7.5%", height: "68%" }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-lg border border-pink-400/60 bg-pink-500/24"
          />
          <div
            style={{ left: "50%", top: "10.5%", width: "68%", height: "7.5%" }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-lg border border-sky-300/60 bg-sky-500/22"
          />

          {/* Nút Dịch chuyển nhanh đủ 16 Khu Phố & Tuyến Phố Tên Dễ Nhớ trên Bản đồ lớn */}
          {[
            { id: "coastal_food_promenade" as CityDistrictId, x: -48, z: -75 },
            { id: "carnival_park" as CityDistrictId, x: 0, z: -54 },
            { id: "street_vendor_lane" as CityDistrictId, x: -96, z: 12 },
            { id: "sports_complex" as CityDistrictId, x: -68, z: -8 },
            { id: "academy" as CityDistrictId, x: -28, z: -24 },
            { id: "arcade_downtown" as CityDistrictId, x: 21, z: -24 },
            { id: "expo_stage" as CityDistrictId, x: 45, z: -24 },
            { id: "skate_kart_park" as CityDistrictId, x: 68, z: -12 },
            { id: "sakura_book_alley" as CityDistrictId, x: 96, z: -16 },
            { id: "central_plaza" as CityDistrictId, x: 0, z: 0 },
            { id: "central_park" as CityDistrictId, x: -33, z: 24 },
            { id: "soccer_stadium" as CityDistrictId, x: 0, z: 26 },
            { id: "beach_pool" as CityDistrictId, x: 34, z: 24 },
            { id: "observatory_hill" as CityDistrictId, x: -50, z: 54 },
            { id: "food_street" as CityDistrictId, x: 38, z: 75 },
            { id: "marina_market" as CityDistrictId, x: 74, z: 62 },
          ].map((pin) => {
            if (
              categoryFilter !== "all" &&
              DISTRICT_CATEGORY_BY_ID[pin.id] !== categoryFilter
            ) {
              return null;
            }
            const dist = CITY_DISTRICTS.find((d) => d.id === pin.id);
            if (!dist) return null;
            const isCur = activeDistrict === dist.id;
            const pos = toMapPct(pin.x, pin.z);
            return (
              <button
                key={dist.id}
                type="button"
                style={pos}
                onClick={(e) => {
                  e.stopPropagation();
                  onTeleportDistrict(dist.id);
                  onClose();
                }}
                className={`absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold shadow-lg transition hover:scale-105 ${
                  isCur
                    ? "border-teal-300 bg-teal-600 text-white ring-2 ring-teal-300/40"
                    : "border-white/25 bg-slate-950/88 text-slate-100 hover:border-cyan-300 hover:bg-slate-900"
                }`}
              >
                <span>{dist.emoji}</span>
                <span className="hidden md:inline">{dist.shortLabel}</span>
              </button>
            );
          })}

          {/* Vị trí trực tiếp của Bản thân & Bạn học đang online */}
          {onlinePlayers
            .filter((p) => p.zone === "city")
            .map((p) => {
              const pos = toMapPct(p.x, p.z);
              const isMe = p.userId === selfUserId;
              return (
                <button
                  key={p.userId}
                  type="button"
                  style={pos}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isMe) {
                      onFocusPlayer(p.userId);
                      onClose();
                    }
                  }}
                  title={p.fullName}
                  className={`absolute z-30 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold shadow-xl transition hover:scale-110 ${
                    isMe
                      ? "border border-white bg-cyan-500 text-slate-950 ring-4 ring-cyan-400/35"
                      : p.role === "teacher"
                        ? "border border-amber-200 bg-amber-500 text-slate-950"
                        : "border border-emerald-200 bg-emerald-600 text-white"
                  }`}
                >
                  <Navigation className="size-2.5" />
                  <span>{isMe ? "Bạn" : p.fullName.split(" ").slice(-1)[0]}</span>
                </button>
              );
            })}
        </div>

        {/* Hải trình Biển Đảo Tổ Quốc ngoài khơi 360°: Hoàng Sa · Trường Sa · Nhà Giàn DK1 · Lý Sơn · Côn Đảo · Phú Quốc */}
        {onSailToArchipelago && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 rounded-2xl border border-amber-400/35 bg-red-950/35 px-3 py-2 text-xs">
            <span className="font-extrabold text-amber-200">
              🇻🇳 Hải trình Biển Đảo Tổ Quốc:
            </span>
            {VIETNAM_SEA_ARCHIPELAGOS.map((arch) => {
              const visited = visitedArchipelagoIds.includes(arch.id);
              return (
                <button
                  key={arch.id}
                  type="button"
                  onClick={() => {
                    onSailToArchipelago(arch.id);
                    onClose();
                  }}
                  className={`flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition hover:scale-105 ${
                    visited
                      ? "border-emerald-400/60 bg-emerald-600/30 text-emerald-100"
                      : "border-amber-300/45 bg-red-700/45 text-amber-100 hover:bg-red-600/70"
                  }`}
                >
                  <span>{arch.emoji}</span>
                  <span>{arch.shortName}</span>
                  {visited && <span className="text-emerald-300">✓</span>}
                </button>
              );
            })}
          </div>
        )}

        {/* Chú thích gọn gàng bên dưới bản đồ */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <span className="size-2.5 rounded-full bg-cyan-400" /> Bạn
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="size-3 text-emerald-400" /> Bạn cùng lớp ({onlinePlayers.length})
            </span>
            <span>🚌 Xe điện tự hành</span>
            <span>💬 NPC Đố vui (+20 Xu)</span>
            <span>🚏 Trạm xe buýt</span>
            <span className="inline-flex items-center gap-1">
              <Sparkles className="size-3 text-sky-300" /> 💎 Tinh thể Tri thức
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-cyan-300">
            <MapPin className="size-3.5" />
            Phím [M] mở / đóng nhanh bản đồ lớn
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
}
