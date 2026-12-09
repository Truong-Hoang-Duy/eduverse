"use client";

import {
  ArrowUpFromLine,
  BookOpen,
  CheckCircle2,
  Rocket,
  Waves,
  X,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  UNDERWATER_BIOMES,
  UNDERWATER_MEGAFAUNA,
  UNDERWATER_RELICS,
  VIETNAM_SEA_ARCHIPELAGOS,
  type UnderwaterBiomeDef,
} from "@/lib/classroom3d/ocean-diving";

/**
 * 1. Thanh Lặn Biển Tối Giản (chỉ hiện khi nhân vật thực sự đang bơi dưới nước biển hoặc đang lặn sâu):
 * - Không hiện đè lên màn hình khi đang đứng khô ráo trên đất liền hay trên đảo Hoàng Sa / Trường Sa!
 * - Đã lược bỏ toàn bộ các nút chuyển nhanh trùng lặp với Bản đồ [M].
 */
export function OceanDivingFloatingBar({
  isAtSeaOrBeachWater,
  isDiving,
  isInSubmarine,
  depthMeters,
  oxygenPct,
  currentBiome,
  seaScooterOn,
  journalCount,
  journalTotal,
  onToggleDive,
  onToggleSeaScooter,
  onOpenJournal,
}: {
  isAtSeaOrBeachWater: boolean;
  isDiving: boolean;
  isInSubmarine: boolean;
  depthMeters: number;
  oxygenPct: number;
  currentBiome: UnderwaterBiomeDef;
  seaScooterOn: boolean;
  journalCount: number;
  journalTotal: number;
  onToggleDive: () => void;
  onToggleSeaScooter: () => void;
  onOpenJournal: () => void;
}) {
  const underwater = isDiving || isInSubmarine;

  if (!isAtSeaOrBeachWater && !underwater) return null;

  if (!underwater) {
    return (
      <div className="pointer-events-auto fixed top-14 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-cyan-300/45 bg-slate-950/85 px-3 py-1 text-xs text-white shadow-xl backdrop-blur-md">
        <Waves className="size-3.5 text-cyan-300" />
        <button
          type="button"
          onClick={onToggleDive}
          className="flex items-center gap-1.5 rounded-full bg-cyan-500 px-2.5 py-0.5 font-extrabold text-slate-950 transition hover:bg-cyan-400"
        >
          <span>🤿 Lặn biển</span>
          <span className="rounded bg-black/20 px-1 font-mono text-[10px]">
            X
          </span>
        </button>
        <button
          type="button"
          onClick={onOpenJournal}
          title="Sổ Hải Trình Đại Dương"
          className="rounded-full bg-white/10 px-2 py-0.5 font-semibold text-cyan-100 hover:bg-white/20"
        >
          📖 {journalCount}/{journalTotal}
        </button>
      </div>
    );
  }

  const lowOxygen = !isInSubmarine && oxygenPct <= 25;

  return (
    <div className="pointer-events-auto fixed top-14 left-1/2 z-20 flex max-w-[95vw] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-full border border-cyan-300/45 bg-slate-950/88 px-3.5 py-1.5 text-xs text-white shadow-2xl backdrop-blur-md">
      <span className="rounded-full bg-cyan-500/25 px-2 py-0.5 font-mono font-black text-cyan-200">
        -{Math.abs(depthMeters).toFixed(1)}m
      </span>
      <span className="hidden font-bold text-white sm:inline">
        {currentBiome.emoji} {currentBiome.shortName}
      </span>

      <div
        className={`flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-bold ${
          isInSubmarine
            ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
            : lowOxygen
              ? "animate-pulse border-rose-400 bg-rose-600/40 text-rose-100"
              : "border-cyan-400/40 bg-cyan-500/15 text-cyan-100"
        }`}
      >
        <span>🫧</span>
        <span className="font-mono font-black">
          {isInSubmarine ? "∞" : `${Math.round(oxygenPct)}%`}
        </span>
      </div>

      {!isInSubmarine && (
        <button
          type="button"
          onClick={onToggleSeaScooter}
          title="Động cơ đẩy tay lặn biển tốc độ cao"
          className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold transition ${
            seaScooterOn
              ? "bg-amber-400 text-slate-950"
              : "bg-white/10 text-amber-200 hover:bg-white/20"
          }`}
        >
          <Rocket className="size-3" />
          <span className="hidden sm:inline">Scooter</span>
        </button>
      )}

      <button
        type="button"
        onClick={onOpenJournal}
        className="flex items-center gap-1 rounded-full bg-white/12 px-2 py-0.5 font-bold text-cyan-200 hover:bg-white/20"
      >
        <BookOpen className="size-3" />
        <span>
          {journalCount}/{journalTotal}
        </span>
      </button>

      <button
        type="button"
        onClick={onToggleDive}
        className="flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-0.5 font-black text-slate-950 hover:bg-emerald-400"
      >
        <ArrowUpFromLine className="size-3" />
        <span>Nổi lên [X]</span>
      </button>
    </div>
  );
}

/** 2. Sổ Nhật Ký Hải Trình Biển Đảo Việt Nam & Đáy Đại Dương (20 kỳ quan sưu tầm). */
export function OceanExplorerJournalDialog({
  open,
  visitedArchipelagoIds,
  collectedRelicIds,
  scannedMegafaunaIds,
  onClose,
}: {
  open: boolean;
  visitedArchipelagoIds: string[];
  collectedRelicIds: string[];
  scannedMegafaunaIds: string[];
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"archipelagos" | "relics" | "fauna">(
    "archipelagos"
  );

  if (!open) return null;

  const totalDiscovered =
    visitedArchipelagoIds.length +
    collectedRelicIds.length +
    scannedMegafaunaIds.length;
  const totalWonders =
    VIETNAM_SEA_ARCHIPELAGOS.length +
    UNDERWATER_RELICS.length +
    UNDERWATER_MEGAFAUNA.length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-cyan-400/45 bg-slate-900 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-gradient-to-r from-cyan-800/95 via-blue-900/95 to-indigo-950/95 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">🇻🇳</span>
            <div>
              <h3 className="text-base font-black">
                Sổ Hải Trình Biển Đảo Tổ Quốc & Thám Hiểm Đại Dương
              </h3>
              <p className="text-xs text-cyan-200">
                Đã khám phá {totalDiscovered}/{totalWonders} cột mốc biển đảo &
                kỳ quan đáy đại dương (dùng Bản đồ [M] hoặc lái tàu ra khơi để khám phá)!
              </p>
            </div>
          </div>
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={onClose}
            className="rounded-full text-white hover:bg-white/15"
          >
            <X className="size-4" />
          </Button>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-white/10 bg-slate-950/50 px-5 py-2.5 text-xs">
          <button
            type="button"
            onClick={() => setTab("archipelagos")}
            className={`rounded-full px-3.5 py-1.5 font-bold transition ${
              tab === "archipelagos"
                ? "bg-red-600 text-amber-200 shadow"
                : "bg-white/10 text-slate-300 hover:bg-white/20"
            }`}
          >
            🇻🇳 Biển Đảo Việt Nam ({visitedArchipelagoIds.length}/
            {VIETNAM_SEA_ARCHIPELAGOS.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("relics")}
            className={`rounded-full px-3.5 py-1.5 font-bold transition ${
              tab === "relics"
                ? "bg-cyan-500 text-slate-950"
                : "bg-white/10 text-slate-300 hover:bg-white/20"
            }`}
          >
            💎 Cổ Vật Đáy Biển ({collectedRelicIds.length}/
            {UNDERWATER_RELICS.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("fauna")}
            className={`rounded-full px-3.5 py-1.5 font-bold transition ${
              tab === "fauna"
                ? "bg-cyan-500 text-slate-950"
                : "bg-white/10 text-slate-300 hover:bg-white/20"
            }`}
          >
            🐋 Sinh Vật Khổng Lồ ({scannedMegafaunaIds.length}/
            {UNDERWATER_MEGAFAUNA.length})
          </button>
        </div>

        {tab === "archipelagos" ? (
          <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2">
            {VIETNAM_SEA_ARCHIPELAGOS.map((arch) => {
              const visited = visitedArchipelagoIds.includes(arch.id);
              return (
                <div
                  key={arch.id}
                  className={`rounded-2xl border p-3.5 ${
                    visited
                      ? "border-amber-400/55 bg-red-950/35"
                      : "border-white/10 bg-white/5"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-black text-amber-200">
                        {arch.emoji} {arch.shortName}
                      </div>
                      <div className="text-[11px] font-semibold text-cyan-300">
                        📍 {arch.coordBadge}
                      </div>
                    </div>
                    {visited && (
                      <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        <CheckCircle2 className="size-3" />+{arch.rewardCoins} Xu
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-200">
                    {arch.heritageFact}
                  </p>
                </div>
              );
            })}
          </div>
        ) : tab === "relics" ? (
          <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2">
            {UNDERWATER_RELICS.map((r) => {
              const found = collectedRelicIds.includes(r.id);
              const biome = UNDERWATER_BIOMES.find((b) => b.id === r.biomeId);
              return (
                <div
                  key={r.id}
                  className={`rounded-2xl border p-3.5 ${
                    found
                      ? "border-cyan-400/45 bg-cyan-500/12"
                      : "border-white/10 bg-white/5"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black">
                      {found
                        ? `${r.emoji} ${r.name}`
                        : `❓ Cổ vật bí ẩn (${biome?.shortName})`}
                    </span>
                    {found && (
                      <span className="flex items-center gap-1 rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        <CheckCircle2 className="size-3" />+{r.rewardCoins} Xu
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {found
                      ? r.knowledgeFact
                      : `Nằm tại khu vực ${biome?.emoji} ${biome?.name} dưới đáy biển!`}
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2">
            {UNDERWATER_MEGAFAUNA.map((m) => {
              const scanned = scannedMegafaunaIds.includes(m.id);
              return (
                <div
                  key={m.id}
                  className={`rounded-2xl border p-3.5 ${
                    scanned
                      ? "border-emerald-400/45 bg-emerald-500/12"
                      : "border-white/10 bg-white/5"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black">
                      {scanned ? `${m.emoji} ${m.name}` : `❓ ${m.emoji} Chưa chụp ảnh`}
                    </span>
                    {scanned && (
                      <span className="rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        ✓ Đã ghi danh
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {scanned
                      ? m.bioFact
                      : `Bơi lại gần ${m.name} dưới đáy biển để chụp ảnh lưu Sổ Đại Dương (+${m.rewardCoins} Xu)!`}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
