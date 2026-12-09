"use client";

import { Anchor, Compass, Footprints, Navigation, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  CITY_FLEET_CRAFTS,
  CITY_HARBOR_DOCKS,
  type CityFleetCraftDef,
  type CityFleetCraftId,
  type HarborDockDef,
} from "@/lib/classroom3d/city-fleet";

export interface CityFleetDialogProps {
  open: boolean;
  activeCraftId: CityFleetCraftId;
  isDriving: boolean;
  isAtSea: boolean;
  onClose: () => void;
  onSelectCraft: (craftId: CityFleetCraftId, customDock?: HarborDockDef) => void;
  onDisembarkToShore: () => void;
}

type FleetFilter = "all" | "sea" | "special" | "land";

export function CityFleetDialog({
  open,
  activeCraftId,
  isDriving,
  isAtSea,
  onClose,
  onSelectCraft,
  onDisembarkToShore,
}: CityFleetDialogProps) {
  const [filter, setFilter] = useState<FleetFilter>("all");

  if (!open) return null;

  const filtered: CityFleetCraftDef[] = CITY_FLEET_CRAFTS.filter((c) => {
    if (filter === "sea")
      return c.domain === "sea" || c.domain === "submersible";
    if (filter === "special")
      return (
        c.domain === "rail" ||
        c.domain === "air" ||
        c.domain === "amphibious"
      );
    if (filter === "land") return c.domain === "land";
    return true;
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-cyan-400/35 bg-[#0B1724] text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Kho 12 Phương Tiện Di Chuyển */}
        <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-cyan-800/90 via-teal-800/90 to-indigo-900/90 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-black/25 text-2xl">
              🚘
            </span>
            <div>
              <h2 className="text-base font-black sm:text-lg">
                Chọn Phương Tiện (13 Xe · Tàu Thủy · Tàu Ngầm Lặn Biển · Máy Bay)
              </h2>
              <p className="text-xs text-cyan-100">
                Chọn Xe đua, Tàu điện, Trực thăng, UFO, Tàu thủy hoặc <strong>Tàu Ngầm Kính Cầu Nautilus</strong> lặn đáy <strong>Đại dương 360°</strong>!
              </p>
            </div>
          </div>
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={onClose}
            className="rounded-full text-white hover:bg-black/20"
          >
            <X className="size-4" />
          </Button>
        </div>

        {/* Bộ lọc 4 nhóm + Nút Cập bến lên bờ nhanh */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-950/60 px-4 py-2.5">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["all", "🌟 Tất cả (12)"],
                ["sea", "🛥️ Tàu thủy & Du thuyền (4)"],
                ["special", "🚆 Tàu điện · Trực thăng · UFO (3)"],
                ["land", "🏎️ Xe đua & Đường bộ (5)"],
              ] as [FleetFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  filter === key
                    ? "bg-cyan-500 text-slate-950 shadow"
                    : "bg-white/8 text-slate-300 hover:bg-white/15"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {isDriving && (
            <Button
              size="xs"
              variant="outline"
              onClick={() => {
                onDisembarkToShore();
                onClose();
              }}
              className="gap-1.5 border-amber-400/50 bg-amber-500/15 font-bold text-amber-200 hover:bg-amber-500/30"
            >
              {isAtSea ? (
                <>
                  <Anchor className="size-3.5" />
                  Cập bến lên bờ đi bộ
                </>
              ) : (
                <>
                  <Footprints className="size-3.5" />
                  Xuống phương tiện đi bộ
                </>
              )}
            </Button>
          )}
        </div>

        {/* Lưới 12 Phương tiện */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((craft) => {
              const isCurrent = isDriving && activeCraftId === craft.id;
              const badgeText =
                craft.domain === "sea"
                  ? "🌊 Lái trên Biển 360°"
                  : craft.domain === "air"
                    ? "☁️ Bay vượt Đảo & Biển"
                    : craft.domain === "amphibious"
                      ? "⚡ Lưỡng cư Phố + Biển"
                      : craft.domain === "rail"
                        ? "🚆 Tàu Điện Cao Tốc"
                        : "🛣️ Đường phố & Đường đua";

              return (
                <button
                  key={craft.id}
                  type="button"
                  onClick={() => {
                    onSelectCraft(craft.id);
                    onClose();
                  }}
                  className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition hover:scale-[1.01] ${
                    isCurrent
                      ? "border-cyan-300 bg-cyan-500/20 ring-2 ring-cyan-400/35"
                      : "border-white/12 bg-white/5 hover:border-cyan-400/60 hover:bg-white/10"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex size-10 items-center justify-center rounded-xl bg-slate-900/90 text-2xl shadow">
                        {craft.emoji}
                      </span>
                      <span className="rounded-full bg-slate-900/90 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
                        {craft.speed.toFixed(1)} m/s
                      </span>
                    </div>
                    <div className="mt-2.5 text-xs font-black text-white">
                      {craft.name}
                    </div>
                    <div className="mt-0.5 text-[10px] font-semibold text-teal-300">
                      {badgeText}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-300">
                      {craft.desc}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2 text-[11px] font-bold">
                    <span
                      className={
                        isCurrent ? "text-emerald-300" : "text-cyan-300"
                      }
                    >
                      {isCurrent ? "✓ Đang cầm lái" : "▶ Bấm lên cầm lái ngay"}
                    </span>
                    <Navigation className="size-3 text-cyan-300" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* 3 Bến Cảng Ra Khơi Nhanh */}
          <div className="rounded-2xl border border-sky-400/25 bg-sky-950/35 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-sky-200">
              <Compass className="size-4 text-sky-300" />
              Xuất phát nhanh từ 3 Bến Cảng Biển quanh Đảo:
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {CITY_HARBOR_DOCKS.map((dock) => (
                <button
                  key={dock.id}
                  type="button"
                  onClick={() => {
                    onSelectCraft(dock.featuredCraftId, dock);
                    onClose();
                  }}
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2 text-left text-xs transition hover:border-sky-300 hover:bg-sky-500/20"
                >
                  <span className="text-lg">{dock.emoji}</span>
                  <div className="min-w-0">
                    <div className="truncate font-bold text-white">
                      {dock.name}
                    </div>
                    <div className="text-[10px] text-sky-300">
                      Hạ thủy ra biển ngay
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
